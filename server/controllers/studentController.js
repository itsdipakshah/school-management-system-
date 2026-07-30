import cloudinary from "cloudinary";
import ErrorHandler from "../middlewares/error.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import Student from "../models/studentModel.js";
import User from "../models/userModel.js";
import Sclass from "../models/sclassModel.js";

// Helper to format Date ISO string to readable YYYY-MM-DD string
const formatStudentDob = (student) => {
  const studentObj = student.toObject ? student.toObject() : { ...student };
  if (studentObj.dob) {
    studentObj.dob = new Date(studentObj.dob).toISOString().split("T")[0];
  }
  return studentObj;
};

// Helper to build MongoDB search criteria for name, email, and rollNum
const buildSearchQuery = (search) => {
  if (!search) return {};
  const searchRegex = new RegExp(search.trim(), "i");
  const numValue = Number(search.trim());

  const searchConditions = [
    { firstName: { $regex: searchRegex } },
    { lastName: { $regex: searchRegex } },
    { email: { $regex: searchRegex } },
    {
      $expr: {
        $regexMatch: {
          input: { $concat: ["$firstName", " ", "$lastName"] },
          regex: search.trim(),
          options: "i",
        },
      },
    },
  ];

  // If search query is a valid number, also match numerical rollNum
  if (!isNaN(numValue)) {
    searchConditions.push({ rollNum: numValue });
  }

  return { $or: searchConditions };
};

export const registerStudent = asyncHandler(async (req, res, next) => {
  const {
    firstName,
    lastName,
    email,
    dob,
    rollNum,
    password,
    address,
    schoolName,
    sclassName,
  } = req.body;

  if (
    !firstName ||
    !lastName ||
    !email ||
    !dob ||
    !rollNum ||
    !password ||
    !address ||
    !schoolName ||
    !sclassName
  ) {
    return next(new ErrorHandler("All student fields are required", 400));
  }

  const existingUser = await User.findOne({ email });
  const existingStudent = await Student.findOne({ email });
  if (existingUser || existingStudent) {
    return next(
      new ErrorHandler("A student with this email already exists", 400)
    );
  }

  if (!req.files?.studentAvatar) {
    return next(new ErrorHandler("Student avatar is required", 400));
  }

  const studentAvatar = req.files.studentAvatar;
  const uploadResult = await cloudinary.v2.uploader.upload(
    studentAvatar.tempFilePath,
    {
      folder: "StudentAvatars",
    }
  );

  if (!uploadResult?.secure_url) {
    return next(new ErrorHandler("Avatar upload failed", 500));
  }

  const user = await User.create({
    name: `${firstName} ${lastName}`,
    email,
    password,
    role: "Student",
  });

  const student = await Student.create({
    user: user._id,
    firstName,
    lastName,
    email,
    dob: new Date(dob),
    rollNum,
    password: user.password,
    address,
    schoolName,
    sclassName,
    role: "Student",
    studentAvatar: {
      public_id: uploadResult.public_id,
      url: uploadResult.secure_url,
    },
  });

  res.status(201).json({
    success: true,
    student: formatStudentDob(student),
  });
});

export const getAllStudents = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = buildSearchQuery(search);

  const rawStudents = await Student.find(filter).select(
    "firstName lastName email rollNum address dob studentAvatar sclassName schoolName user"
  );

  const students = rawStudents.map(formatStudentDob);

  res.status(200).json({
    success: true,
    students,
  });
});

export const getStudentById = asyncHandler(async (req, res, next) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return next(new ErrorHandler("Student not found", 404));
  }

  res.status(200).json({
    success: true,
    student: formatStudentDob(student),
  });
});

const normalizeClassValue = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const text = String(value).trim().toLowerCase();
  const numericMatch = text.match(/(\d+)/);
  if (numericMatch) return numericMatch[1];
  return text.replace(/^class\s*/, "").replace(/\s+/g, "");
};

export const getStudentsByClass = asyncHandler(async (req, res) => {
  const incomingClassName = req.params.sclassName || "";
  const incomingKey = normalizeClassValue(incomingClassName);
  const { search } = req.query;

  const classRecords = await Sclass.find({}).select("sclassName");
  const matchingClassNames = classRecords
    .map((item) => item.sclassName)
    .filter(Boolean)
    .filter((name) => normalizeClassValue(name) === incomingKey);

  const classFilters = [incomingClassName, ...matchingClassNames].filter(Boolean);
  const classPattern = incomingKey
    ? new RegExp(`(^|[^\\d])${incomingKey}([^\\d]|$)`, "i")
    : null;

  const classCondition = {
    $or: [
      { sclassName: { $in: classFilters } },
      ...(classPattern ? [{ sclassName: { $regex: classPattern } }] : []),
    ],
  };

  const searchQuery = buildSearchQuery(search);

  const query = Object.keys(searchQuery).length
    ? { $and: [classCondition, searchQuery] }
    : classCondition;

  const rawStudents = await Student.find(query).select(
    "firstName lastName email rollNum address dob studentAvatar sclassName schoolName user"
  );

  const studentByClass = rawStudents.map(formatStudentDob);

  res.status(200).json({
    success: true,
    studentByClass,
  });
});

export const updateStudent = asyncHandler(async (req, res, next) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return next(new ErrorHandler("Student not found", 404));
  }

  const {
    email,
    password,
    firstName,
    lastName,
    dob,
    rollNum,
    address,
    schoolName,
    sclassName,
  } = req.body;

  if (email && email !== student.email) {
    const emailInUse = await Student.findOne({ email });
    if (emailInUse) {
      return next(new ErrorHandler("Email already in use", 400));
    }
    student.email = email;
    if (student.user) {
      const existingUser = await User.findById(student.user).select("+password");
      if (existingUser) {
        existingUser.email = email;
        await existingUser.save();
      }
    }
  }

  if (password && student.user) {
    const existingUser = await User.findById(student.user).select("+password");
    if (existingUser) {
      existingUser.password = password;
      await existingUser.save();
      student.password = existingUser.password;
    }
  }

  if (firstName) student.firstName = firstName;
  if (lastName) student.lastName = lastName;
  if (dob) student.dob = new Date(dob);
  if (rollNum) student.rollNum = rollNum;
  if (address) student.address = address;
  if (schoolName) student.schoolName = schoolName;
  if (sclassName) student.sclassName = sclassName;

  if (req.files?.studentAvatar) {
    const uploadResult = await cloudinary.v2.uploader.upload(
      req.files.studentAvatar.tempFilePath,
      { folder: "StudentAvatars" }
    );
    if (!uploadResult?.secure_url) {
      return next(new ErrorHandler("Avatar upload failed", 500));
    }
    student.studentAvatar = {
      public_id: uploadResult.public_id,
      url: uploadResult.secure_url,
    };
  }

  await student.save();

  res.status(200).json({
    success: true,
    student: formatStudentDob(student),
  });
});

export const deleteStudent = asyncHandler(async (req, res, next) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return next(new ErrorHandler("Student not found", 404));
  }

  if (student.user) {
    await User.findByIdAndDelete(student.user);
  }

  await student.deleteOne();

  res.status(200).json({
    success: true,
    message: "Student deleted successfully",
  });
});