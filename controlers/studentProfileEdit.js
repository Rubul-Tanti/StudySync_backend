const StudentModel=require('../db/studenSchema')
const editStudentProfile = async (req, res) => {
    try {
        const { studentId } = req.params; // or get from req.user if using auth middleware
        const { name, email, phone, gender, dob, country, profileImage } = req.body;

        // Find student
        const student = await StudentModel.findById(studentId);
        
        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        // Check if email is being changed and if it's already taken by another user
        if (email && email !== student.persnalDetails.email) {
            const emailExists = await StudentModel.findOne({ 
                "persnalDetails.email": email,
                _id: { $ne: studentId }
            });
            
            if (emailExists) {
                return res.status(400).json({
                    success: false,
                    message: "Email already in use"
                });
            }
        }

        // Update personal details
        if (name) student.persnalDetails.name = name;
        if (email) student.persnalDetails.email = email;
        if (phone) student.persnalDetails.phone = phone;
        if (gender) student.persnalDetails.gender = gender;
        if (dob) student.persnalDetails.dob = dob;
        if (country) student.persnalDetails.country = country;
        if (profileImage) student.persnalDetails.profileImage = profileImage;

        // Save updated student
        await student.save();

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: {
                persnalDetails: student.persnalDetails
            }
        });

    } catch (error) {
        console.error("Error updating student profile:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating profile",
            error: error.message
        });
    }
}
module.exports=editStudentProfile