import { NextFunction, Request, Response } from 'express'
import { ProductService } from '../services/product.service'
import {
  CreateProductInput,
  ListProductsQuery,
  ProductIdParam,
  UpdateProductInput,
} from '../validators/product.validator'

export class ProductController {
  static async createProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const data = req.validated.body as CreateProductInput
      const product = await ProductService.createProduct(data)
      res.status(201).json(product)
    } catch (err) {
      next(err)
    }
  }

  static async getProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const query = req.validated.query as ListProductsQuery
      const products = await ProductService.getAllProducts(query)
      res.json(products)
    } catch (err) {
      next(err)
    }
  }

  static async getProductById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.validated.params as ProductIdParam
      const product = await ProductService.getProductById(id)
      res.json(product)
    } catch (err) {
      next(err)
    }
  }

  static async updateProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.validated.params as ProductIdParam
      const data = req.validated.body as UpdateProductInput
      const product = await ProductService.updateProduct(id, data)
      res.json(product)
    } catch (err) {
      next(err)
    }
  }

  static async deleteProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.validated.params as ProductIdParam
      await ProductService.deleteProduct(id)
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }
}
