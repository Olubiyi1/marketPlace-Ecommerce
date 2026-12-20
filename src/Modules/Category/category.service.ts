import categoryRepository from "../../Repository/category.repository.js";
import AppError from "../../ErrorHandlers/appError.js";

class CategoryService{

    async getAllCategory(){
        return await categoryRepository.getAllCategory()
    }
    async createCategory(name:string){
       const existingCategory = await categoryRepository.findCategoryByName(name)

       if(!name || !name.trim()){
        throw new AppError("Category name cannot be blank",400)
       }

       if(existingCategory){
        throw new AppError("Category already exists",400)
       }
      
       return await categoryRepository.createCategory(name)
    }

    async findCategoryById(id:string){
        const category = await categoryRepository.findCategoryById(id)
        if(!category){
            throw new AppError("Please select a category",400)
        }
        return category;
    }

    async findCategoryByName(name:string){
        const category = await categoryRepository.findCategoryByName(name)
           if(!category){
            throw new AppError("Please select a category",400)
        }
        return category;
    }
    
}

export default new CategoryService;