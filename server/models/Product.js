import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      enum: [
        'Dairy & Alternatives',
        'Grains & Oats',
        'Plant Protein',
        'Fresh Produce',
        'Pantry Staples',
        'Supplements & Seeds',
      ],
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      required: true,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    dietaryTags: {
      type: [String],
      default: [],
    },
    nutritionPerUnit: {
      proteinGrams: { type: Number, default: 0 },
      calories: { type: Number, default: 0 },
      carbsGrams: { type: Number, default: 0 },
      fatsGrams: { type: Number, default: 0 },
    },
    defaultShelfLifeDays: {
      type: Number,
      default: 30,
    },
    avgDailyConsumptionUnits: {
      type: Number,
      default: 0.1,
    },
    aiSelectionCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ name: 'text', description: 'text' });

const Product = mongoose.model('Product', productSchema);
export default Product;
