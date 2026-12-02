import mongoose from 'mongoose';

const pantryItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    lastPurchasedDate: {
      type: Date,
      required: true,
    },
    lastQuantityBought: {
      type: Number,
      required: true,
    },
    purchaseHistory: [
      {
        date: { type: Date },
        qty: { type: Number },
      },
    ],
    calculatedDailyBurnRate: {
      type: Number,
      required: true,
    },
    predictedRunOutDate: {
      type: Date,
      required: true,
    },
    isSnoozedUntil: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

pantryItemSchema.index({ userId: 1, productId: 1 }, { unique: true });

const PantryItem = mongoose.model('PantryItem', pantryItemSchema);
export default PantryItem;
