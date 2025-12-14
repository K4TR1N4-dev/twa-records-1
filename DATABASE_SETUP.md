# TWA Digital Anecdotal Records System

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Server

```bash
npm start
```

The server will run on `http://localhost:3000`

### 3. Open the Application

Open `TWA-REC.html` in your web browser (or serve it through the Express server)

## What Changed

✅ **Migrated from localStorage to Database**

- All student records are now saved to the server database (`data/students.json`)
- API endpoints handle save, search, update, and delete operations
- No appearance changes - the UI works exactly the same way

## API Endpoints

- **GET** `/api/students` - Get all students
- **GET** `/api/students/search/:query` - Search students by name
- **GET** `/api/students/:key` - Get single student record
- **POST** `/api/students` - Save or update student record
- **DELETE** `/api/students/:key` - Delete student record

## Database Format

Records are stored in `data/students.json` with the following structure:

```json
{
  "key": "student_name|lrn",
  "name": "Student Name",
  "grade": "Grade and Section",
  "gender": "Male/Female/Other",
  "lrn": "LRN",
  "parent": "Parent Number",
  "adviser": "Adviser Name",
  "counts": {
    "minor": 0,
    "major": 0,
    "serious": 0
  },
  "offenses": {
    "minor": [],
    "major": [],
    "serious": []
  },
  "anecdotal": {...}
}
```

## Notes

- Make sure the server is running before using the application
- The database file is automatically created on first run
- All data persists across browser sessions
