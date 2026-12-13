// const User = require("../models/User");
// const generateToken = require("../utils/generateToken");
// const bcrypt = require("bcryptjs");

// //Register User
// const registerUser = async (req,res) => {
//     try{
//         const {name,mobile,password} = req.body;

//         if(!name || !mobile || !password){
//             return res.status(400).json({
//                 success:false,
//                 message:"Please provide all required fields"
//             });
//         }

//         if(mobile.length !== 10){
//             return res.status(400).json({
//                 success:false,
//                 message:"Mobile number must be 10 digits"
//             });
//         }

//         if(password.length < 6){
//             return res.status(400).json({
//                 success:false,
//                 message:"Password must be at least 6 characters"
//             });
//         }

//         const existingUser = await User.findOne({mobile});
//         if(existingUser){
//             return res.status(400).json({
//                 success:false,
//                 message:"Mobile number already registered"
//             });
//         }

//         const hashedPassword = await bcrypt.hash(password,10);

//         const user = await User.create({
//             name,
//             mobile,
//             password:hashedPassword
//         });

//         res.status(201).json({
//             success:true,
//             message:"User registered successfully",
//             user:{
//                 id:user._id,
//                 name:user.name,
//                 mobile:user.mobile
//             },
//         });
//     } catch(error){
//         if (error.code === 11000) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Mobile number already registered",
//             });
//         }
//         res.status(500).json({
//             success:false,
//             message:"Registration failed",
//         });
//     }
// };

// //Login User
// const loginUser = async (req,res) => {
//     try{
//         const {mobile,password} = req.body;

//         if(!mobile || !password){
//             return res.status(400).json({
//                 success:false,
//                 message:"Please provide all required fields"
//             });
//         }

//         const user = await User.findOne({mobile}).select("+password");

//         if(!user){
//             return res.status(400).json({
//                 success:false,
//                 message:"Invalid mobile number or password"
//             });
//         }

//         const isPasswordValid = await bcrypt.compare(password,user.password);

//         if(!isPasswordValid){
//             return res.status(400).json({
//                 success:false,
//                 message:"Invalid mobile number or password"
//             });
//         }

//         const token = generateToken(user._id);

//         res.status(200).json({
//             success:true,
//             message:"Login successfully",
//             token,
//             user:{
//                 id:user._id,
//                 name:user.name,
//                 mobile:user.mobile
//             },
//         });
//     } catch(error){
//         res.status(500).json({
//             success:false,
//             message:"Login failed",
//         });
//     }
// };

// //profile
// const profile = async (req,res) => {
//     return res.status(200).json({
//         success:true,
//         user:{
//             name:req.user.name,
//             mobile:req.user.mobile
//         },
//     });
// };

// module.exports = {
//     registerUser,
//     loginUser,
//     profile
// };

const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const bcrypt = require("bcryptjs");

// Login security settings
const MAX_LOGIN_ATTEMPTS = 3;
const LOCK_TIME = 10 * 60 * 1000; // 10 minutes

// Register User
const registerUser = async (req, res) => {
  try {
    const { name, mobile, password } = req.body;

    if (!name || !mobile || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    const cleanMobile = String(mobile).trim();

    if (!/^\d{10}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be 10 digits",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({
      mobile: cleanMobile,
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Mobile number already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      mobile: cleanMobile,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        mobile: user.mobile,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Mobile number already registered",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
};

// Login User
const loginUser = async (req, res) => {
  try {
    const { mobile, password } = req.body;

    if (!mobile || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide mobile number and password",
      });
    }

    const cleanMobile = String(mobile).trim();

    const user = await User.findOne({
      mobile: cleanMobile,
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid mobile number or password",
      });
    }

    const now = Date.now();

    // Check whether account is currently locked
    if (user.lockUntil && user.lockUntil.getTime() > now) {
      const remainingMs = user.lockUntil.getTime() - now;
      const remainingMinutes = Math.ceil(remainingMs / 60000);

      return res.status(423).json({
        success: false,
        locked: true,
        message: `Account temporarily locked. Try again in ${remainingMinutes} minute(s).`,
        remainingTime: Math.ceil(remainingMs / 1000),
      });
    }

    // Reset expired lockout
    if (user.lockUntil && user.lockUntil.getTime() <= now) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

      // Lock account after 3 incorrect attempts
      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_TIME);

        await user.save();

        return res.status(423).json({
          success: false,
          locked: true,
          message:
            "Too many incorrect attempts. Your account is locked for 10 minutes.",
          remainingTime: 600,
        });
      }

      await user.save();

      const attemptsLeft = MAX_LOGIN_ATTEMPTS - user.failedLoginAttempts;

      return res.status(401).json({
        success: false,
        message: `Invalid mobile number or password. ${attemptsLeft} attempt(s) remaining.`,
        attemptsLeft,
      });
    }

    // Successful login: reset failed attempts
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        mobile: user.mobile,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

// Profile
const profile = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: {
      name: req.user.name,
      mobile: req.user.mobile,
    },
  });
};

module.exports = {
  registerUser,
  loginUser,
  profile,
};
