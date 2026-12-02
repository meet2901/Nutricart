import mongoose from 'mongoose';
import Product from '../models/Product.js';

export async function listProducts(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      tags = '',
      maxPrice = '',
      inStockOnly = '',
    } = req.query;

    const query = {};

    const searchTerm = String(search || '').trim();
    if (searchTerm) {
      const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { name: regex },
        { description: regex },
        { category: regex },
        { dietaryTags: regex },
      ];
    }

    const cleanCategory = String(category || '').trim();
    if (cleanCategory && cleanCategory !== 'All') {
      query.category = cleanCategory;
    }

    const tagArray = Array.isArray(tags)
      ? tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
      : String(tags || '')
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean);

    if (tagArray.length > 0) {
      query.dietaryTags = { $all: tagArray };
    }

    if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      query.price = { $lte: Number(maxPrice) };
    }

    if (inStockOnly === 'true' || inStockOnly === true) {
      query.stock = { $gt: 0 };
    }

    const products = await Product.find(query).lean();

    return res.json({
      count: products.length,
      products,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getProductById(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const product = await Product.findById(req.params.id).lean();
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    return res.json(product);
  } catch (err) {
    return next(err);
  }
}
