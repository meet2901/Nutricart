import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    name: { type: String },
    qty: { type: Number },
    priceAtPurchase: { type: Number },
    proteinAtPurchase: { type: Number },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: [orderItemSchema],
    totalAmount: {
      type: Number,
      required: true,
    },
    totalProteinGrams: {
      type: Number,
      required: true,
    },
    orderSource: {
      type: String,
      enum: ['ai_meal_planner', 'pantry_restock', 'manual'],
      default: 'manual',
    },
    deliverySlot: {
      type: String,
      default: 'Express 30 mins',
    },
    status: {
      type: String,
      enum: ['Order Placed', 'Packing', 'Out for Delivery', 'Delivered'],
      default: 'Order Placed',
    },
  },
  {
    timestamps: true,
  }
);

const Order = mongoose.model('Order', orderSchema);
export default Order;
