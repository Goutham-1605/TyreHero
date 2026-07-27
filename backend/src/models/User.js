const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
    {
        name:{
            type: String, 
            required: true, 
            trim: true
        },
        email:{
            type: String,
            required: true,
            unique : true,
            lowercase : true
        },
         phone: { 
            type: String, 
            required: true 
            },
        password: { 
            type: String, 
            required: true 
            },
        role: { 
            type: String, 
            enum: ["USER", "MECHANIC", "ADMIN"], 
            default: "USER" 
            },
        isActive: { 
            type: Boolean, 
            default: true 
            },
            
    },
        {timestamps: true}
);
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  
});
userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
