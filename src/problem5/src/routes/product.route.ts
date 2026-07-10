import { Router } from 'express'
import { ProductController } from '../controllers/product.controller'
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
  productIdParamSchema,
} from '../validators/product.validator'
import { validate } from '../middlewares/validate'

const router = Router()

router.post(
  '/',
  validate({ body: createProductSchema }),
  ProductController.createProduct,
)

router.get(
  '/',
  validate({ query: listProductsQuerySchema }),
  ProductController.getProducts,
)

router.get(
  '/:id',
  validate({ params: productIdParamSchema }),
  ProductController.getProductById,
)

router.put(
  '/:id',
  validate({ params: productIdParamSchema, body: updateProductSchema }),
  ProductController.updateProduct,
)

router.delete(
  '/:id',
  validate({ params: productIdParamSchema }),
  ProductController.deleteProduct,
)

export default router
