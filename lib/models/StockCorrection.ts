import mongoose, { Schema } from 'mongoose';

const StockCorrectionSchema = new Schema({
  outletId: { type: Schema.Types.ObjectId, ref: 'Outlet', required: true },
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  operationKey: { type: String, required: true },
  referenceNumber: { type: String, required: true },
  oldQuantity: { type: Number, required: true },
  newQuantity: { type: Number, required: true },
  oldCost: { type: Number, required: true },
  newCost: { type: Number, required: true },
  valueDelta: { type: Number, required: true },
  reason: { type: String, required: true },
  locationId: { type: Schema.Types.ObjectId, ref: 'StockLocation', required: true },
  voucherId: { type: Schema.Types.ObjectId, ref: 'Voucher' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

StockCorrectionSchema.index({ outletId: 1, operationKey: 1 }, { unique: true });

export default mongoose.models.StockCorrection || mongoose.model('StockCorrection', StockCorrectionSchema);
