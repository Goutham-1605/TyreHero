const User = require("../models/User");
const jwt = require("jsonwebtoken");
const devpulse = require("../utils/devpulse")


const generateToken = (userId, role)=> {
    return jwt.sign(
        { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "15m" }
    );

}
const generateRefreshToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
};

const register = async(req,res) => {
    try {

        const { name , email, password,phone, role} = req.body
        
        existingUser = await User.findOne({email});
        if(existingUser){
            res.status(409).json({message:"User already Exist"});
        }
        const user = await User.create({name,email,password,phone, role: role || "USER"});
        const accessToken = generateToken(user._id, role);
        const refreshToken = generateToken(user._id, role);
        res.status(200).json({
            message: "Registration successful",
            user,
            accessToken,
            refreshToken
        });
    } catch(error){
        res.status(500).json({message:"Registration Failed", error:error.message})
    }    

}
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      devpulse.emit({
        service: "auth",
        eventType: "login_failed",
        severity: "warning",
        message: "Login attempt for non-existent email",
        metadata: { email },
      });
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      devpulse.emit({
        service: "auth",
        eventType: "login_failed",
        severity: "warning",
        message: "Incorrect password on login attempt",
        metadata: { email, userId: user._id.toString() },
      });
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isActive) {
      devpulse.emit({
        service: "auth",
        eventType: "login_blocked",
        severity: "warning",
        message: "Login attempt on disabled account",
        metadata: { email, userId: user._id.toString() },
      });
      return res.status(403).json({ message: "Account is disabled" });
    }

    const accessToken = generateToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id, user.role);

    res.json({ message: "Login successful", user, accessToken, refreshToken });
  } catch (error) {
    res.status(500).json({ message: "Login failed", error: error.message });
  }
};


const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Failed to get user", error: error.message });
  }
};

module.exports = { register, login, getMe };
