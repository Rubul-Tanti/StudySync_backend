const jobModule = require("../db/jobPost");
const { ApiError } = require("../middleware/Error");

// Create Job
const createJob = async (req, res, next) => {
  try {
    const { name, id, title, description, language, course, budget ,profilePic,socketId} = req.body;
    if (!name || !id || !title || !description || !language || !course || !budget) {
      return res.status(400).json({ message: "Enter all fields", success: false });
    }

    const job = await jobModule.create({
      postedBy: { name, id,profilePic,socketId },
      title,
      description,
      budget,
      course,
      language,
    });

    res.status(201).json({ success: true, message: "Job created successfully", data: job });
  } catch (e) {
    next(new ApiError(e.message, 500));
  }
};

// Delete Job
const deleteJob = async (req, res, next) => {
  try {
    const id = req.params.id;
console.log(id)
    if (!id) return next(new ApiError("Job ID is required", 400));

    const deletedobj = await jobModule.findByIdAndDelete(id);

    if (!deletedobj) return next(new ApiError("Job not found", 404));

    res.status(200).json({ success: true, message: "Job deleted successfully" });
  } catch (e) {
    next(new ApiError(e.message, 500));
  }
};

// Update Job
const updateJob = async (req, res, next) => {
  try {
    const { title, description, language, course, budget, id } = req.body;
    const job = await jobModule.findByIdAndUpdate(
      id,
      {
        title,
        description,
        budget,
        course,
        language,
      },
      { new: true } // return updated job
    );

    if (!job) return next(new ApiError("Job not found", 404));

    res.status(200).json({ success: true, message: "Job updated successfully", data: job });
  } catch (e) {
    next(new ApiError(e.message, 500));
  }
};
const fetchPost = async (req, res) => {
  try {
    // Get skip and limit from URL params
    const skip = parseInt(req.params.skip) || 0;
    const limit = parseInt(req.params.limit) || 20;
    
    // Calculate page from skip and limit
    const page = Math.floor(skip / limit) + 1;

    // Get filters from query params
    const {
      search,
      jobType,
      location,
      salaryMin,
      salaryMax,
      experience,
      sortBy = 'recent' // recent, salary-high, salary-low
    } = req.query;

    const filter = {};

    // Search filter (searches in title, description, company name)
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } }
      ];
    }

    // Job type filter (Full-time, Part-time, Contract, etc.)
    if (jobType && jobType !== "All") {
      filter.jobType = jobType;
    }

    // Location filter
    if (location) {
      filter.location = { $regex: location, $options: "i" };
    }

    // Salary range filter (using 'budget' field from your schema)
    if (salaryMin || salaryMax) {
      filter.budget = {};
      if (salaryMin) filter.budget.$gte = Number(salaryMin);
      if (salaryMax) filter.budget.$lte = Number(salaryMax);
    }

    // Experience level filter
    if (experience) {
      filter.experience = experience;
    }

    // Sorting
    let sort = {};
    switch (sortBy) {
      case 'recent':
        sort = { postedAt: -1 }; // Most recent first (using postedAt from your schema)
        break;
      case 'salary-high':
        sort = { budget: -1 }; // Highest salary first
        break;
      case 'salary-low':
        sort = { budget: 1 }; // Lowest salary first
        break;
      default:
        sort = { postedAt: -1 };
    }

    const allposts = await jobModule
      .find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('postedBy', 'name'); // Populate postedBy name

    if (!allposts) {
      return res.status(500).json({ success: false, message: "Internal Error" });
    }

    const total = await jobModule.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    const hasNext = skip + limit < total;
    const hasPrev = skip > 0;

    res.status(200).json({
      success: true,
      message: "Successfully fetched data",
      data: {
        allposts,
        pagination: {
          currentPage: page,
          totalPages,
          total,
          hasNext,
          hasPrev,
          limit: limit,
          skip: skip
        },
        // Keep backward compatibility
        hasNext,
        hasPrev
      }
    });
  } catch (e) {
    throw new ApiError(500, e.message);
  }
};

module.exports = { fetchPost };
const fetchMyPosts=async(req,res)=>{
  try{
    console.log("pass")
    const allposts = await jobModule.find({
  "postedBy.id": req.body.id,
  // "postedBy.name": req.body.name,
});
  res.status(200).json({success:true,message:"successfully fetched Data",data:allposts})
}catch(e){
  throw new ApiError(e.message,500)
}
}
const fetchJob = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, message: "Job ID is required" });
    }

    const job = await jobModule.findById(id);

    if (!job) {
      return res.status(404).json({ success: false, message: "No job found" });
    }

    return res.status(200).json({ success: true, data: job });

  } catch (error) {
    console.error("Error fetching job:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
const SendProposal = async (req, res) => {
  try {
    console.log("pass");
    const { proposal, postId, userId, username, userImage } = req.body;
console.log(proposal, postId, userId, username, userImage )
    if (!proposal || !postId || !userId || !username) {
      return res.status(400).json({ success: false, message: "Enter all fields" });
    }

    // Check if the user already applied for this post
    const job = await jobModule.findById(postId);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    const alreadyApplied = job.applicants.find((app)=>app.id==userId)

console.log(alreadyApplied)
    if (alreadyApplied) {
      return res.status(400).json({
        success: false,
        message: "You have already sent a proposal for this job",
      });
    }

    // Push the new proposal if not already applied
    job.applicants.push({
      name: username,
      id: userId,
      profilePic: userImage,
      proposal,
    });

    await job.save();

    res.status(200).json({
      success: true,
      message: "Proposal sent successfully",
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: e.message,
    });
  }
};

const nothire=async(req,res)=>{
    try {
    const { jobId, proposalId } = req.body;
      console.log(proposalId)
    if (!jobId || !proposalId) {
      return res.status(400).json({ success: false, message: "Job ID and Proposal ID are required" });
    }

    // Find job and pull applicant with matching proposalId
    const updatedJob = await jobModule.findByIdAndUpdate(
      jobId,
      { $pull: { applicants: {id: proposalId } } },
      { new: true }
    );
    if (!updatedJob) {
      return res.status(404).json({ success: false, message: "Job post not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Proposal deleted successfully",
      job: updatedJob,
    });
  } catch (error) {
    throw new ApiError(error.message,500)
  }
}

module.exports = { createJob, deleteJob, updateJob,fetchPost,fetchMyPosts ,fetchJob,SendProposal,nothire};
