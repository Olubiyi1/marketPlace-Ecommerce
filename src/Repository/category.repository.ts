import prisma from "../lib/prisma.js";

class CategoryRepository{

    async createCategory(name:string){
        return prisma.category.create({
            data:{
                name
            }
        })
    }

    async findCategoryById(categoryId:string){
    return await prisma.category.findUnique({
      where:{
        id:categoryId
      }
    })
  }

  async findProductsByCategory(categoryId:string){
    return await prisma.category.findMany({
      where:{
        id:categoryId
      }
    })
  }

  async findCategoryByName(name:string){
    return await prisma.category.findUnique({
      where:{
        name
      }
    })
  }

}

export default new CategoryRepository;