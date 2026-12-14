
const express = require('express');
const db = require('./database');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const uploadFolder = path.join(__dirname, 'private-uploads');

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

const app = express();

app.use(express.urlencoded({ extended: false }));

// HOME PAGE
app.get('/', (req, res) => {
    res.send(`
        <h1>CampusConnect Student Portal</h1>

        <h2>Insecure Login (Testing Only)</h2>
        <form action="/login-insecure" method="POST">
            <input name="username" placeholder="Username" required>
            <input name="password" placeholder="Password" required>
            <button type="submit">Insecure Login</button>
        </form>

        <h2>Secure Login</h2>
        <form action="/login-secure" method="POST">
            <input name="username" placeholder="Username" required>
            <input name="password" placeholder="Password" required>
            <button type="submit">Secure Login</button>
        </form>

        <h2>Profile Picture Upload</h2>
        <a href="/upload">Upload Profile Picture</a>
    `);
});

// INSECURE LOGIN - SQL INJECTION VULNERABLE
app.post('/login-insecure', (req, res) => {
    const { username, password } = req.body;

    const sql = `SELECT * FROM students WHERE username = '${username}' AND password = '${password}'`;

    db.get(sql, (err, user) => {
        if (err) return res.status(500).send('Database error');

        if (user) {
            res.send('Login Successful! (Insecure Login)');
        } else {
            res.send('Invalid Username or Password');
        }
    });
});

// SECURE LOGIN - PARAMETERIZED QUERY
app.post('/login-secure', (req, res) => {
    const { username, password } = req.body;

    const sql = `SELECT * FROM students WHERE username = ? AND password = ?`;

    db.get(sql, [username, password], (err, user) => {
        if (err) return res.status(500).send('Database error');

        if (user) {
            res.send('Login Successful! (Secure Login)');
        } else {
            res.send('Invalid Username or Password');
        }
    });
});

// MULTER STORAGE CONFIGURATION
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
    cb(null, uploadFolder);
},

    filename: (req, file, cb) => {
        const uniqueName = crypto.randomUUID() +
            path.extname(file.originalname).toLowerCase();

        cb(null, uniqueName);
    }
});

// FILE TYPE VALIDATION
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png'];
    const allowedExtensions = ['.jpg', '.jpeg', '.png'];

    const ext = path.extname(file.originalname).toLowerCase();

    if (
        allowedTypes.includes(file.mimetype) &&
        allowedExtensions.includes(ext)
    ) {
        cb(null, true);
    } else {
        cb(new Error('Only JPG and PNG images are allowed!'));
    }
};

// MULTER SETTINGS
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024
    }
});

// UPLOAD PAGE
app.get('/upload', (req, res) => {
    res.send(`
        <h1>CampusConnect Profile Picture Upload</h1>

        <form action="/upload" method="POST"
              enctype="multipart/form-data">

            <input type="file" name="profilePicture" required>
            <button type="submit">Upload Picture</button>
        </form>

        <p>Allowed formats: JPG and PNG</p>
        <p>Maximum size: 2 MB</p>
    `);
});

// HANDLE FILE UPLOAD
app.post('/upload', (req, res) => {
    upload.single('profilePicture')(req, res, (err) => {

        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).send(
                    'File too large! Maximum size is 2 MB.'
                );
            }

            return res.status(400).send('Upload error: ' + err.message);
        }

        if (err) {
            return res.status(400).send(err.message);
        }

        if (!req.file) {
            return res.status(400).send('Please select a file.');
        }

        res.send('Profile picture uploaded successfully!');
    });
});

// START SERVER
app.listen(3000, () => {
    console.log('CampusConnect running at http://localhost:3000');
});
