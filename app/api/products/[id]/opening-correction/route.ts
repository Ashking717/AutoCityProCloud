import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import mongoose from 'mongoose';

import ActivityLog from '@/lib/models/ActivityLog';
import InventoryMovement from '@/lib/models/InventoryMovement';
import StockCorrection from '@/lib/models/StockCorrection';
import StockLocation from '@/lib/models/StockLocation';
import Product from '@/lib/models/ProductEnhanced';
import { verifyToken } from '@/lib/auth/jwt';
import { connectDB } from '@/lib/db/mongodb';
import { hasPermission } from '@/lib/types/roles';
import { adjustProductLocationStock, ensureProductHasLocationStock } from '@/lib/services/locationStockService';
import { postInventoryAdjustmentAccounting } from '@/lib/services/transactionalAccountingService';

const round = (value: number) => Number(value.toFixed(2));

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  let session: mongoose.ClientSession | undefined;
  try {
    const token = cookies().get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = verifyToken(token);
    if (!hasPermission(user.role, 'canManageInventory')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    if (!user.outletId || !mongoose.Types.ObjectId.isValid(user.outletId) || !mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid outlet or product' }, { status: 400 });
    }
    const body = await request.json();
    const key = String(request.headers.get('idempotency-key') || body.idempotencyKey || '').trim();
    const reason = String(body.reason || '').trim();
    const quantity = Number(body.quantity);
    const costPrice = Number(body.costPrice);
    const expectedQuantity = Number(body.expectedQuantity);
    const expectedCostPrice = Number(body.expectedCostPrice);
    if (!key || key.length > 160 || !reason || !Number.isFinite(quantity) || quantity < 0 ||
      !Number.isFinite(costPrice) || costPrice < 0 || !Number.isFinite(expectedQuantity) ||
      !Number.isFinite(expectedCostPrice) || !mongoose.Types.ObjectId.isValid(body.locationId)) {
      return NextResponse.json({ error: 'Location, valid quantities and prices, reason, and correction key are required' }, { status: 400 });
    }
    if (reason.length > 500 || Math.abs(quantity - Number(quantity.toFixed(6))) > 1e-9 ||
      Math.abs(costPrice - Number(costPrice.toFixed(4))) > 1e-9) {
      return NextResponse.json({ error: 'Use at most six quantity decimals, four cost decimals, and a reason under 500 characters' }, { status: 400 });
    }
    await connectDB();
    const outletId = new mongoose.Types.ObjectId(user.outletId);
    const userId = new mongoose.Types.ObjectId(user.userId);
    const productId = new mongoose.Types.ObjectId(params.id);
    const operationKey = `opening-correction:${productId}:${key}`;
    const prior: any = await StockCorrection.findOne({ outletId, operationKey }).lean();
    if (prior) return NextResponse.json({ success: true, referenceNumber: prior.referenceNumber, idempotent: true });

    session = await mongoose.startSession();
    let result: any;
    await session.withTransaction(async () => {
      const duplicate = await StockCorrection.findOne({ outletId, operationKey }).session(session!);
      if (duplicate) {
        result = { success: true, referenceNumber: duplicate.referenceNumber, idempotent: true };
        return;
      }
      const product: any = await Product.findOne({ _id: productId, outletId, isActive: { $ne: false } }).session(session!);
      if (!product) throw new Error('Product not found');
      const oldQuantity = Number(product.currentStock || 0);
      const oldCost = Number(product.costPrice || 0);
      if (oldQuantity !== expectedQuantity || oldCost !== expectedCostPrice) throw new Error('Product stock or cost changed; refresh before correcting');
      const quantityDelta = Number((quantity - oldQuantity).toFixed(6));
      if (Math.abs(quantityDelta) < 0.000001 && round(quantity * costPrice - oldQuantity * oldCost) === 0) {
        throw new Error('Enter a changed stock quantity or cost price');
      }
      const selectedLocation = await StockLocation.findOne({ _id: body.locationId, outletId, isActive: true }).session(session!);
      if (!selectedLocation) throw new Error('Selected stock location was not found');
      let location: any;
      if (Math.abs(quantityDelta) >= 0.000001) {
        await ensureProductHasLocationStock(product, outletId, userId, session!);
        location = await adjustProductLocationStock({ product, outletId, locationId: body.locationId, quantityDelta, userId, session: session! });
      }
      const valueDelta = round(quantity * costPrice - oldQuantity * oldCost);
      const referenceId = new mongoose.Types.ObjectId();
      const referenceNumber = `COR-${referenceId.toHexString().slice(-10).toUpperCase()}`;
      const date = new Date();
      const accounting = await postInventoryAdjustmentAccounting({
        referenceId, referenceNumber, productName: product.name, sku: product.sku,
        quantity: Math.sign(valueDelta), unitCost: Math.abs(valueDelta), date, reason,
        outletId, postingKey: `${operationKey}:gl`,
      }, userId, session!);
      product.currentStock = quantity;
      product.costPrice = costPrice;
      await product.save({ session });
      if (location) {
        await InventoryMovement.create([{
          productId, productName: product.name, sku: product.sku, movementType: 'ADJUSTMENT',
          quantity: quantityDelta, unit: product.unit, unitCost: costPrice,
          totalValue: quantityDelta * costPrice, referenceType: 'ADJUSTMENT', referenceId,
          referenceNumber, locationId: location.location._id, locationName: location.location.name,
          locationBalanceAfter: location.newQuantity, balanceAfter: quantity, date, notes: reason,
          outletId, createdBy: userId, voucherId: accounting.voucherId,
          ledgerEntriesCreated: Boolean(accounting.voucherId), operationKey,
        }], { session });
      }
      await StockCorrection.create([{
        outletId, productId, operationKey, referenceNumber, oldQuantity, newQuantity: quantity,
        oldCost, newCost: costPrice, valueDelta, reason, locationId: selectedLocation._id,
        voucherId: accounting.voucherId, createdBy: userId,
      }], { session });
      await ActivityLog.create([{
        userId, username: user.email, actionType: 'update', module: 'products', outletId, timestamp: date,
        description: `Opening stock correction ${referenceNumber}: ${product.sku}, quantity ${oldQuantity} to ${quantity}, cost QAR ${oldCost} to QAR ${costPrice}. ${reason}`,
      }], { session });
      result = { success: true, referenceNumber, product, valueDelta };
    });
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Opening stock correction failed' }, { status: 400 });
  } finally {
    if (session) await session.endSession();
  }
}
