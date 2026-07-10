import { NextFunction, Request, Response } from 'express'
import createError from 'http-errors'
import { ProductController } from '../src/controllers/product.controller'
import { ProductService } from '../src/services/product.service'
import type {
  CreateProductInput,
  ListProductsQuery,
  ProductIdParam,
  UpdateProductInput,
} from '../src/validators/product.validator'

jest.mock('../src/services/product.service', () => ({
  ProductService: {
    createProduct: jest.fn(),
    getAllProducts: jest.fn(),
    getProductById: jest.fn(),
    updateProduct: jest.fn(),
    deleteProduct: jest.fn(),
  },
}))

const mockedService = ProductService as jest.Mocked<typeof ProductService>

const buildProduct = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  name: 'Keyboard',
  description: 'Mechanical keyboard',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  deletedAt: null,
  ...overrides,
})

interface MockContext {
  req: Request
  res: Response
  next: NextFunction
  jsonMock: jest.Mock
  statusMock: jest.Mock
  sendMock: jest.Mock
}

const buildContext = (
  validated: {
    body?: unknown
    query?: unknown
    params?: unknown
  } = {},
): MockContext => {
  const jsonMock = jest.fn()
  const sendMock = jest.fn()
  const statusMock = jest.fn().mockReturnThis()

  const res = {
    status: statusMock,
    json: jsonMock,
    send: sendMock,
  } as unknown as Response

  const req = { validated } as unknown as Request
  const next = jest.fn() as unknown as NextFunction

  return { req, res, next, jsonMock, statusMock, sendMock }
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe('ProductController.createProduct', () => {
  const body: CreateProductInput = {
    name: 'Keyboard',
    description: 'Mechanical keyboard',
  }

  it('creates a product and responds with 201 and the created product', async () => {
    const created = buildProduct()
    mockedService.createProduct.mockResolvedValue(created as never)

    const { req, res, next, statusMock, jsonMock } = buildContext({ body })

    await ProductController.createProduct(req, res, next)

    expect(mockedService.createProduct).toHaveBeenCalledTimes(1)
    expect(mockedService.createProduct).toHaveBeenCalledWith(body)
    expect(statusMock).toHaveBeenCalledWith(201)
    expect(jsonMock).toHaveBeenCalledWith(created)
    expect(next).not.toHaveBeenCalled()
  })

  it('forwards service errors to next', async () => {
    const error = new Error('db down')
    mockedService.createProduct.mockRejectedValue(error)

    const { req, res, next, statusMock, jsonMock } = buildContext({ body })

    await ProductController.createProduct(req, res, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(statusMock).not.toHaveBeenCalled()
    expect(jsonMock).not.toHaveBeenCalled()
  })
})

describe('ProductController.getProducts', () => {
  const query: ListProductsQuery = { page: 1, limit: 10 }

  it('returns the paginated result from the service', async () => {
    const result = {
      data: [buildProduct()],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    }
    mockedService.getAllProducts.mockResolvedValue(result as never)

    const { req, res, next, jsonMock } = buildContext({ query })

    await ProductController.getProducts(req, res, next)

    expect(mockedService.getAllProducts).toHaveBeenCalledWith(query)
    expect(jsonMock).toHaveBeenCalledWith(result)
    expect(next).not.toHaveBeenCalled()
  })

  it('forwards service errors to next', async () => {
    const error = new Error('query failed')
    mockedService.getAllProducts.mockRejectedValue(error)

    const { req, res, next, jsonMock } = buildContext({ query })

    await ProductController.getProducts(req, res, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(jsonMock).not.toHaveBeenCalled()
  })
})

describe('ProductController.getProductById', () => {
  const params: ProductIdParam = { id: 1 }

  it('returns the product looked up by id', async () => {
    const product = buildProduct()
    mockedService.getProductById.mockResolvedValue(product as never)

    const { req, res, next, jsonMock } = buildContext({ params })

    await ProductController.getProductById(req, res, next)

    expect(mockedService.getProductById).toHaveBeenCalledWith(1)
    expect(jsonMock).toHaveBeenCalledWith(product)
    expect(next).not.toHaveBeenCalled()
  })

  it('responds with null when the service returns null', async () => {
    mockedService.getProductById.mockResolvedValue(null as never)

    const { req, res, jsonMock } = buildContext({ params })

    await ProductController.getProductById(req, res, buildContext().next)

    expect(jsonMock).toHaveBeenCalledWith(null)
  })

  it('forwards service errors to next', async () => {
    const error = new Error('lookup failed')
    mockedService.getProductById.mockRejectedValue(error)

    const { req, res, next, jsonMock } = buildContext({ params })

    await ProductController.getProductById(req, res, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(jsonMock).not.toHaveBeenCalled()
  })
})

describe('ProductController.updateProduct', () => {
  const params: ProductIdParam = { id: 1 }
  const body: UpdateProductInput = { name: 'Updated name' }

  it('updates the product and responds with the updated product', async () => {
    const updated = buildProduct({ name: 'Updated name' })
    mockedService.updateProduct.mockResolvedValue(updated as never)

    const { req, res, next, jsonMock } = buildContext({ params, body })

    await ProductController.updateProduct(req, res, next)

    expect(mockedService.updateProduct).toHaveBeenCalledWith(1, body)
    expect(jsonMock).toHaveBeenCalledWith(updated)
    expect(next).not.toHaveBeenCalled()
  })

  it('forwards a NotFound error to next when the product does not exist', async () => {
    const error = new createError.NotFound('Product not found')
    mockedService.updateProduct.mockRejectedValue(error)

    const { req, res, next, jsonMock } = buildContext({ params, body })

    await ProductController.updateProduct(req, res, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(jsonMock).not.toHaveBeenCalled()
  })
})

describe('ProductController.deleteProduct', () => {
  const params: ProductIdParam = { id: 1 }

  it('deletes the product and responds with 204 and no body', async () => {
    mockedService.deleteProduct.mockResolvedValue(buildProduct() as never)

    const { req, res, next, statusMock, sendMock } = buildContext({ params })

    await ProductController.deleteProduct(req, res, next)

    expect(mockedService.deleteProduct).toHaveBeenCalledWith(1)
    expect(statusMock).toHaveBeenCalledWith(204)
    expect(sendMock).toHaveBeenCalledWith()
    expect(next).not.toHaveBeenCalled()
  })

  it('forwards a NotFound error to next when the product does not exist', async () => {
    const error = new createError.NotFound('Product not found')
    mockedService.deleteProduct.mockRejectedValue(error)

    const { req, res, next, statusMock, sendMock } = buildContext({ params })

    await ProductController.deleteProduct(req, res, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(statusMock).not.toHaveBeenCalled()
    expect(sendMock).not.toHaveBeenCalled()
  })
})
