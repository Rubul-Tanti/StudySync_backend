const dotenv = require("dotenv");
const {
  AccessToken,
  RoomServiceClient,
  RoomParticipantPermission,
} = require("livekit-server-sdk");
const StudentModel = require("../db/studenSchema");
const teacherModel = require("../db/teacerScheama");
const ClassModel = require("../db/class");

dotenv.config();

const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;
const livekitHost = process.env.LIVEKIT_URL;

const roomService = new RoomServiceClient(livekitHost, apiKey, apiSecret);

// Generate join token
exports.generateToken = async (req, res) => {
  try {
    const date = new Date().toLocaleDateString();
    const month = new Date().getMonth();
    const { identity, roomName, role } = req.body;
    
    console.log(identity, roomName);
    
    if (!identity || !roomName) {
      return res.status(400).json({ message: "identity and roomName required" });
    }
  
    const classObj = await ClassModel.findById(roomName);
    if (!classObj) {
      return res.status(404).json({ message: "Class not found" });
    }

    // Check authorization
    if (JSON.stringify(classObj[role].id) !== JSON.stringify(identity)) {
      return res.status(402).json({ message: "unauthorized" });
    }

    const lastSession = classObj.sessions[classObj.sessions.length - 1];

    if (classObj.sessions.length === 0 || lastSession.date !== date) {
      // Add new session
      await ClassModel.findByIdAndUpdate(
        roomName,
        {
          $push: {
            sessions: {
              date: date,
              startTime: classObj.classTime.start,
              endTime: classObj.classTime.end,
              duration: 60,
              month: month,
              status: "ongoing",
              attendance: {
                studentPresent: role === "student",
                teacherPresent: role === "teacher",
              },
            },
          },
        },
        { new: true }
      );
    } else {
      // Update existing session attendance - FIXED
      const updateField = role === "student" 
        ? "sessions.$.attendance.studentPresent" 
        : "sessions.$.attendance.teacherPresent";
      
      await ClassModel.updateOne(
        { 
          _id: roomName, 
          "sessions.date": date  // ✅ Correct: Query the sessions array
        },
        {
          $set: {
            [updateField]: true,  // Only update the relevant role
          },
        }
      );
    }

    const at = new AccessToken(apiKey, apiSecret, { identity });
    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
    });

    const token = await at.toJwt();
    res.json({ token, url: livekitHost });
  } catch (err) {
    console.error("Token Error:", err);
    res.status(500).json({ message: "Failed to generate token" });
  }
};

// List active rooms
exports.listRooms = async (req, res) => {
  try {
    const rooms = await roomService.listRooms();
    res.json(rooms);
  } catch (err) {
    console.error("List Error:", err);
    res.status(500).json({ message: "Failed to list rooms" });
  }
};

// Remove participant
exports.removeParticipant = async (req, res) => {
  try {
    const { roomName, identity } = req.body;
    await roomService.removeParticipant(roomName, identity);
    res.json({ message: `${identity} removed from ${roomName}` });
  } catch (err) {
    console.error("Remove Error:", err);
    res.status(500).json({ message: "Failed to remove participant" });
  }
};

// End room
