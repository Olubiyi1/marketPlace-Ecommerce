import prisma from "../lib/prisma.js";
import type { CreateProductData,UpdateProductData } from "../Modules/Products/product.dto.js";

class ProductRepository {
  // Create a new product
  async createProduct(data: CreateProductData) {
    return await prisma.product.create({
      data
    });
  }

  // create many product
  async createManyProducts(data: CreateProductData[]) {
    return prisma.product.createMany({data});
}

  // Find a product by ID
  async findProductById(id: string) {
    return await prisma.product.findUnique({
      where: { id },
    });
  }

  // Find all products
  async findAllProducts(skip:number,limit:number) {

    const where= {isAvailable:true}
    const [products, totalProducts] = await Promise.all([
        prisma.product.findMany({
        where,
        skip,
        take:limit,
        orderBy:[{createdAt:"desc"},{id:"desc"}]
    }),
    prisma.product.count({where})
    ]);
    return{
      products,totalProducts
    }

  }

  async searcproduct(search:string){
    return prisma.product.findFirst({
      where:{
        isAvailable:true,
        name:{
          contains:search,
          mode:"insensitive"
        }
      }
    })

  }

  async findProductByCategory(categoryId:string){ 
    return await prisma.product.findMany({
      where:{
        categoryId
      }
    })

  }

  // Update a product
  async updateProduct(id: string, data: UpdateProductData) {
    return await prisma.product.update({
      where: { id },
      data,
    });
  }

  //soft  Delete a product
  async deactivateProduct(id: string) {
    return await prisma.product.update({
      where: { id },data:{isAvailable:false}
    });
  }
  
}

export default new ProductRepository();