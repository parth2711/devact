const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please add a valid email'],
    },
    password: {
      type: String,
      required: [
        function() { return !this.githubId; },
        'Please add a password'
      ],
      minlength: 6,
      select: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    githubUsername: {
      type: String,
      default: '',
      trim: true,
    },
    codeforcesHandle: {
      type: String,
      default: '',
      trim: true,
    },
    leetcodeUsername: {
      type: String,
      default: '',
      trim: true,
    },
    githubId: {
      type: String,
      sparse: true,
      unique: true,
    },
    isGithubVerified: {
      type: Boolean,
      default: false,
    },
    isCodeforcesVerified: {
      type: Boolean,
      default: false,
    },
    codeforcesVerificationToken: {
      type: String,
    },
    // Optional — only required when enabling public profile.
    // sparse: true allows multiple null values with unique constraint.
    // NOTE: Verify behavior on your MongoDB Atlas version (7.x+ is fine).
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9_]{3,20}$/, 'Username must be 3-20 lowercase alphanumeric characters or underscores'],
    },
    isPublicProfile: {
      type: Boolean,
      default: false,
    },
    wakatimeApiKey: {
      type: String,
      select: false,
    },
    wakatimeConfiguredAt: {
      type: Date,
      default: null,
    },
    githubAccessToken: {
      type: String,
      select: false,
    },
    stackoverflowId: {
      type: String,
      trim: true,
    },
    npmPackages: {
      type: [{
        type: String,
        match: [/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/, 'Invalid npm package name']
      }],
      validate: [
        function(val) { return val.length <= 10; },
        '{PATH} exceeds the limit of 10 packages'
      ]
    },
    pypiPackages: {
      type: [{
        type: String,
        match: [/^([A-Z0-9]|[A-Z0-9][A-Z0-9._-]*[A-Z0-9])$/i, 'Invalid PyPI package name']
      }],
      validate: [
        function(val) { return val.length <= 10; },
        '{PATH} exceeds the limit of 10 packages'
      ]
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true,
  }
);

function encryptSecret(plainText) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(process.env.ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(plainText);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decryptSecret(cipherText, userId, label) {
  if (!cipherText) return null;
  try {
    const textParts = cipherText.split(':');
    const iv = Buffer.from(textParts.shift(), 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(process.env.ENCRYPTION_KEY), iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch {
    console.warn(`[Encryption] Failed to decrypt ${label} for user ${userId}. Returning null.`);
    return null;
  }
}

// Hash password and encrypt secrets before saving
userSchema.pre('save', async function (next) {
  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }

  // Encrypt WakaTime API key via AES-256-CBC
  if (this.isModified('wakatimeApiKey') && this.wakatimeApiKey && !this.wakatimeApiKey.includes(':')) {
    this.wakatimeApiKey = encryptSecret(this.wakatimeApiKey);
    this.wakatimeConfiguredAt = new Date(); // Reset configured timer on new key
  }

  // Encrypt GitHub OAuth access token via AES-256-CBC
  if (this.isModified('githubAccessToken') && this.githubAccessToken && !this.githubAccessToken.includes(':')) {
    this.githubAccessToken = encryptSecret(this.githubAccessToken);
  }

  next();
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate and hash password token
userSchema.methods.getResetPasswordToken = function () {
  // Generate token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token and set to resetPasswordToken field
  this.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  // Set expire (10 minutes)
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

  return resetToken;
};

// Decrypt WakaTime key with graceful degradation
userSchema.methods.getDecryptedWakatimeKey = function () {
  return decryptSecret(this.wakatimeApiKey, this._id, 'WakaTime key');
};

// Decrypt GitHub OAuth access token with graceful degradation
userSchema.methods.getDecryptedGithubToken = function () {
  return decryptSecret(this.githubAccessToken, this._id, 'GitHub OAuth token');
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
