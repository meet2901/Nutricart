import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

const VALID_STATUSES = ['Order Placed', 'Packing', 'Out for Delivery', 'Delivered'];

export async function adminCreateProduct(req, res, next) {
  try {
    const { name, category, price, stock = 0 } = req.body || {};
    if (!String(name || '').trim() || !String(category || '').trim() || price === undefined) {
      return res.status(400).json({ error: 'Product name, category, and price are required.' });
    }
    if (!Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ error: 'Price must be a non-negative number.' });
    }
    if (!Number.isFinite(Number(stock)) || Number(stock) < 0) {
      return res.status(400).json({ error: 'Stock must be a non-negative number.' });
    }

    const product = await Product.create({
      name: String(name).trim(),
      description: String(req.body.description || ''),
      category: String(category).trim(),
      price: Number(price),
      unit: String(req.body.unit || '1 pack').trim(),
      stock: Number(stock),
      imageUrl: String(req.body.imageUrl || ''),
      dietaryTags: Array.isArray(req.body.dietaryTags)
        ? req.body.dietaryTags
        : ['vegetarian', 'egg-free'],
      nutritionPerUnit: {
        proteinGrams: Number(req.body.nutritionPerUnit?.proteinGrams) || 0,
        calories: Number(req.body.nutritionPerUnit?.calories) || 0,
        carbsGrams: Number(req.body.nutritionPerUnit?.carbsGrams) || 0,
        fatsGrams: Number(req.body.nutritionPerUnit?.fatsGrams) || 0,
      },
      defaultShelfLifeDays: Number(req.body.defaultShelfLifeDays) || 30,
      avgDailyConsumptionUnits: Number(req.body.avgDailyConsumptionUnits) || 0.1,
    });

    return res.status(201).json({ product: product.toObject() });
  } catch (err) {
    return next(err);
  }
}

export async function adminUpdateProduct(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    if (
      req.body?.price !== undefined &&
      (!Number.isFinite(Number(req.body.price)) || Number(req.body.price) < 0)
    ) {
      return res.status(400).json({ error: 'Price must be a non-negative number.' });
    }
    if (
      req.body?.stock !== undefined &&
      (!Number.isFinite(Number(req.body.stock)) || Number(req.body.stock) < 0)
    ) {
      return res.status(400).json({ error: 'Stock must be a non-negative number.' });
    }

    const { _id: _ignore, ...rawUpdates } = req.body || {};
    const updates = {
      ...rawUpdates,
      ...(rawUpdates.price !== undefined ? { price: Number(rawUpdates.price) } : {}),
      ...(rawUpdates.stock !== undefined ? { stock: Math.max(0, Number(rawUpdates.stock)) } : {}),
    };

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    }).lean();

    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
}

export async function adminDeleteProduct(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const deleted = await Product.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ message: 'Product deleted', deletedId: String(deleted._id) });
  } catch (err) {
    return next(err);
  }
}

export async function adminGetOrders(req, res, next) {
  try {
    const rawOrders = await Order.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const orders = rawOrders.map((o) => {
      const u = o.userId && typeof o.userId === 'object' ? o.userId : null;
      return {
        ...o,
        userId: u ? String(u._id) : o.userId,
        customer: u ? { _id: u._id, name: u.name, email: u.email } : null,
      };
    });

    return res.json({ count: orders.length, orders });
  } catch (err) {
    return next(err);
  }
}

export async function adminUpdateOrderStatus(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const { status } = req.body || {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Allowed: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: 'after' }
    ).lean();

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    return res.json({ order });
  } catch (err) {
    return next(err);
  }
}

export async function adminGetAnalytics(req, res, next) {
  try {
    const [totalSkus, lowStockProducts, topAiProducts, orderStats] = await Promise.all([
      Product.countDocuments({}),
      Product.find({ stock: { $lt: 10 } }).sort({ stock: 1 }).lean(),
      Product.find({}).sort({ aiSelectionCount: -1 }).limit(5).lean(),
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$totalAmount' },
            totalProteinDeliveredGrams: { $sum: '$totalProteinGrams' },
          },
        },
      ]),
    ]);

    const agg = orderStats[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      totalProteinDeliveredGrams: 0,
    };

    return res.json({
      totalSkus,
      lowStockProducts,
      totalOrders: agg.totalOrders,
      totalRevenue: agg.totalRevenue,
      totalProteinDeliveredGrams: agg.totalProteinDeliveredGrams,
      topAiProducts,
    });
  } catch (err) {
    return next(err);
  }
}
