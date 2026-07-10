import createError from 'http-errors'
import { Prisma, Product } from '../generated/prisma/client'
import { ListProductsQuery } from '../validators/product.validator'
import { PaginatedResult } from '../types/pagination.type'
import { prisma } from './prisma.service'

export class ProductService {
  static async createProduct(
    data: Prisma.ProductCreateInput,
  ): Promise<Product> {
    return prisma.product.create({ data })
  }

  static async getProductById(id: number): Promise<Product | null> {
    return prisma.product.findFirst({ where: { id, deletedAt: null } })
  }

  static async getAllProducts(
    options: ListProductsQuery,
  ): Promise<PaginatedResult<Product>> {
    const { name, page, limit } = options
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      ...(name ? { name: { contains: name } } : {}),
    }

    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      prisma.product.count({ where }),
    ])

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  static async updateProduct(
    id: number,
    data: Prisma.ProductUpdateInput,
  ): Promise<Product> {
    const product = await this.getProductById(id)
    if (!product) {
      throw new createError.NotFound('Product not found')
    }

    return prisma.product.update({ where: { id }, data })
  }

  static async deleteProduct(id: number): Promise<Product> {
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    })
    if (!product) {
      throw new createError.NotFound('Product not found')
    }

    return prisma.product.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
  }
}
