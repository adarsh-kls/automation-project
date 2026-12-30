import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    street: {
      type: String,
      trim: true,
      maxlength: [200, 'Street cannot exceed 200 characters'],
      default: '',
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      maxlength: [100, 'State cannot exceed 100 characters'],
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true,
      match: [/^[A-Za-z0-9\-\s]{4,12}$/, 'Please provide a valid postal code'],
    },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    usn: {
      type: String,
      required: [true, 'USN is required'],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [5, 'USN must be at least 5 characters'],
      maxlength: [30, 'USN cannot exceed 30 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits'],
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    address: {
      type: addressSchema,
      required: [true, 'Address is required'],
    },
    branch: {
      type: String,
      required: [true, 'Branch is required'],
      trim: true,
      maxlength: [100, 'Branch cannot exceed 100 characters'],
    },
    graduationYear: {
      type: Number,
      required: [true, 'Graduation year is required'],
      min: [2000, 'Graduation year must be 2000 or later'],
      max: [2100, 'Graduation year cannot exceed 2100'],
      validate: {
        validator: Number.isInteger,
        message: 'Graduation year must be a whole number',
      },
    },
    tenthPercentage: {
      type: Number,
      required: [true, '10th percentage is required'],
      min: [0, '10th percentage cannot be negative'],
      max: [100, '10th percentage cannot exceed 100'],
    },
    twelfthPercentage: {
      type: Number,
      min: [0, '12th percentage cannot be negative'],
      max: [100, '12th percentage cannot exceed 100'],
      default: null,
    },
    diplomaPercentage: {
      type: Number,
      min: [0, 'Diploma percentage cannot be negative'],
      max: [100, 'Diploma percentage cannot exceed 100'],
      default: null,
    },
    currentCGPA: {
      type: Number,
      required: [true, 'Current CGPA is required'],
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10'],
    },
    activeBacklogs: {
      type: Number,
      default: 0,
      min: [0, 'Active backlogs cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Active backlogs must be a whole number',
      },
    },
    historyBacklogs: {
      type: Number,
      default: 0,
      min: [0, 'History backlogs cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'History backlogs must be a whole number',
      },
    },
    profileCompleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Query indexes for admin filtering and sorting
studentSchema.index({ branch: 1, graduationYear: 1 });
studentSchema.index({ currentCGPA: -1 });

studentSchema.pre('save', function updateProfileCompleted() {
  const hasSecondaryScore =
    this.twelfthPercentage !== null && this.twelfthPercentage !== undefined
      ? true
      : this.diplomaPercentage !== null && this.diplomaPercentage !== undefined;

  this.profileCompleted = Boolean(
    this.usn &&
      this.phone &&
      this.dateOfBirth &&
      this.address?.city &&
      this.address?.state &&
      this.address?.postalCode &&
      this.branch &&
      this.graduationYear &&
      this.tenthPercentage !== undefined &&
      this.currentCGPA !== undefined &&
      hasSecondaryScore
  );
});

const Student = mongoose.model('Student', studentSchema);

export default Student;
