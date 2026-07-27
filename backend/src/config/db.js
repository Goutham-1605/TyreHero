const mongoose = require("mongoose")

const connectDB = async ()=> {
    try {
        await mongoose.connect(process.env.MONGODB_URI)
        console.log("MongoDB connected succesfully")
    } catch (error) {
        console.log("Failed to connect Database")
        process.exit(1)
    }
}

module.exports = connectDB;