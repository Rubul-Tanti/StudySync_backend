const { ApiError } = require("../middleware/Error");
const teacherModel = require("../db/teacerScheama");

const teacherList = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      name,
      subject,
      ratting,
      gender,
      language,
    } = req.query;

    const filter = {};

    // Filter by teacher name (inside persnalDetails)
    if (name) {
      filter["persnalDetails.name"] = { $regex: name, $options: "i" };
    }

    // Filter by subject (inside profesnalDetails.specializations)
    if (subject && subject !== "All") {
      filter["profesnalDetails.specializations"] = subject;
    }

    // Filter by rating (root-level field)
    if (ratting) {
      filter["ratting"] = ratting;
    }

    // Filter by gender (inside persnalDetails)
    if (gender) {
      filter["persnalDetails.gender"] = gender;
    }

    // Filter by language (inside persnalDetails.languageSpoken)
    if (language) {
      filter["persnalDetails.languageSpoken"] = language;
    }

    // Pagination
    const skip = (page - 1) * limit;

    const teachers = await teacherModel
      .find(filter)
      .skip(skip)
      .limit(Number(limit));

    const total = await teacherModel.countDocuments(filter);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      count: teachers.length,
      data: teachers,
    });
  } catch (e) {
    next(new ApiError(e.message, 500));
  }
};


const teacherDetails=async(req,res)=>{
  try{
    const {id}=req.params
    console.log(id)
    if(!id){return res.status(500).json({message:"enter param",success:false})}
    const teacher=await teacherModel.findById(id)
    if(!teacher){
      {return res.status(500).json({message:"teacher not found",success:false})}
    }
    res.status(200).json({success:true,data:teacher})
  }catch(e){
    throw new ApiError(e.message,500)
  }
}

module.exports = { teacherList,teacherDetails };
