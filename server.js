const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname)));

// MongoDB connection
const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/hackathon';
mongoose.connect(mongoURI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Schema
const submissionSchema = new mongoose.Schema({
  fullname: String,
  email: String,
  phone: String,
  year: String,
  hasTeam: String,
  teamName: String,
  timestamp: { type: Date, default: Date.now }
});

const Submission = mongoose.model('Submission', submissionSchema);

// Path to data file (for local backup)
const dataFile = path.join(__dirname, 'data.json');

// Ensure data.json exists
if (!fs.existsSync(dataFile)) {
  fs.writeFileSync(dataFile, JSON.stringify([]));
}

// Handle form submission
app.post('/submit', async (req, res) => {
  const submissionData = {
    fullname: req.body.fullname,
    email: req.body.email,
    phone: req.body.phone,
    year: req.body.year,
    hasTeam: req.body.hasTeam,
    teamName: req.body.teamName || null
  };

  try {
    // Save to MongoDB
    const submission = new Submission(submissionData);
    await submission.save();
    console.log('Submission saved to DB:', submission);

    // Also save to local file as backup
    let data = [];
    try {
      data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    } catch (err) {
      console.error('Error reading data file:', err);
    }
    data.push({ ...submissionData, timestamp: new Date().toISOString() });
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));

    res.send('<h1>Thank you for registering!</h1><p>Your submission has been received.</p><a href="/">Back to form</a>');
  } catch (err) {
    console.error('Error saving submission:', err);
    res.status(500).send('Error saving submission');
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});