import mongoose, { Schema, Document } from 'mongoose';
import './Category';
import { normalizeProductUnit } from '@/lib/utils/productUnit';

export interface IProduct extends Document {
  name: string;
  description?: string;
  location?: string;
  category: mongoose.Types.ObjectId;
  sku: string;
  barcode?: string;
  partNumber?: string;
  isVehicle: boolean;
  vin?: string;
  carMake?: string;
  carModel?: string;
  variant?: string;
  yearFrom?: number;
  yearTo?: number;
  color?: string;
  costPrice: number;
  sellingPrice: number;
  taxRate: number;
  discount?: number;
  currentStock: number;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  unit: string;
  images: string[];
  primaryImage?: string;
  isActive: boolean;
  outletId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  operationKey?: string;
  yearRange?: string; // Virtual property
}

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },

    description: { type: String, default: '' },

    // Legacy field: kept only so old products can be migrated into StockLocation.
    location: {
      type: String,
      default: '',
      trim: true
    },

    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },

    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },

    barcode: {
      type: String,
      default: '',
      trim: true
    },

    barcodeAliases: { type: [String], default: [] },

    // ✅ PART NUMBER (UNIQUE PER OUTLET)
    partNumber: {
      type: String,
      default: '',
      trim: true,
      uppercase: true
    },

    isVehicle: { type: Boolean, default: false },

    vin: {
      type: String,
      trim: true,
      uppercase: true
    },

    carMake: { type: String, default: '' },
    carModel: { type: String, default: '' },
    variant: { type: String, default: '' },

    yearFrom: {
      type: Number,
      default: null,
      min: 1900,
      max: 2100,
      validate: {
        validator: function (this: IProduct, value: number) {
          if (!value) return true;
          if (this.yearTo) return value <= this.yearTo;
          return true;
        },
        message: 'yearFrom must be less than or equal to yearTo'
      }
    },

    yearTo: {
      type: Number,
      default: null,
      min: 1900,
      max: 2100,
      validate: {
        validator: function (this: IProduct, value: number) {
          if (!value) return true;
          if (this.yearFrom) return value >= this.yearFrom;
          return true;
        },
        message: 'yearTo must be greater than or equal to yearFrom'
      }
    },

    color: { type: String, default: '' },

    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },

    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    discount: { type: Number, default: 0, min: 0 },

    currentStock: { type: Number, required: true, default: 0 },
    minStock: { type: Number, default: 0 },
    maxStock: { type: Number, default: 1000 },
    reorderPoint: { type: Number, default: 0 },

    unit: { type: String, default: 'pcs', set: normalizeProductUnit },

    images: { type: [String], default: [] },
    primaryImage: { type: String, default: '' },

    isActive: { type: Boolean, default: true },

    outletId: {
      type: Schema.Types.ObjectId,
      ref: 'Outlet',
      required: true
    },
    operationKey: { type: String, trim: true },
  },
  { timestamps: true }
);

/* ===================== INDEXES ===================== */

// SKU unique per outlet
ProductSchema.index({ outletId: 1, sku: 1 }, { unique: true });

// ✅ PART NUMBER unique per outlet (ignores empty values)
ProductSchema.index(
  { outletId: 1, partNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      // MongoDB partial indexes do not support $ne. Since saved part numbers
      // are trimmed strings, $gt: '' includes only non-empty values while
      // allowing any number of legacy products with an empty part number.
      partNumber: { $gt: '' }
    }
  }
);

// Performance indexes
ProductSchema.index({ outletId: 1, isActive: 1 });
ProductSchema.index({ outletId: 1, isVehicle: 1 });
ProductSchema.index({ outletId: 1, category: 1 });
ProductSchema.index({ outletId: 1, barcode: 1 });
ProductSchema.index({ outletId: 1, carMake: 1 });
ProductSchema.index({ outletId: 1, yearFrom: 1, yearTo: 1 });
ProductSchema.index(
  { outletId: 1, operationKey: 1 },
  { unique: true, partialFilterExpression: { operationKey: { $type: 'string' } } }
);

/* ===================== VIRTUALS ===================== */

ProductSchema.virtual('yearRange').get(function () {
  if (!this.yearFrom && !this.yearTo) return '';
  if (this.yearFrom && !this.yearTo) return `${this.yearFrom}+`;
  if (!this.yearFrom && this.yearTo) return `Up to ${this.yearTo}`;
  if (this.yearFrom === this.yearTo) return `${this.yearFrom}`;
  return `${this.yearFrom}-${this.yearTo}`;
});

/* ===================== MODEL ===================== */

const Product =
  mongoose.models.Product ||
  mongoose.model<IProduct>('Product', ProductSchema);

export default Product;
