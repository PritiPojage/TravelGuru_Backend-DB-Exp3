
const express = require("express");

const app = express();
const PORT = 3000;

app.use(express.json());

// Home route
app.get("/", (req, res) => {
  res.send("Travel Destination API is running successfully!");
});

// Sample travel destinations stored in memory
let destinations = [
  {
    id: 1,
    name: "Goa",
    country: "India",
    duration: 5,
    budget: 15000
  },
  {
    id: 2,
    name: "Manali",
    country: "India",
    duration: 4,
    budget: 12000
  },
  {
    id: 3,
    name: "Bali",
    country: "Indonesia",
    duration: 7,
    budget: 45000
  },
  {
    id: 4,
    name: "Paris",
    country: "France",
    duration: 10,
    budget: 80000
  },
  {
    id: 5,
    name: "Switzerland",
    country: "Switzerland",
    duration: 8,
    budget: 95000
  }
];

let nextId = 6;

// Validate destination data
function validateDestination(req, res, next) {
  const { name, country, duration, budget } = req.body;

  if (
    typeof name !== "string" ||
    name.trim() === "" ||
    typeof country !== "string" ||
    country.trim() === "" ||
    !Number.isInteger(duration) ||
    duration <= 0 ||
    typeof budget !== "number" ||
    !Number.isFinite(budget) ||
    budget < 0
  ) {
    return res.status(400).json({
      error: "Name and country must be non-empty strings, duration must be a positive integer, and budget must be a non-negative number."
    });
  }

  req.body.name = name.trim();
  req.body.country = country.trim();

  next();
}

// Validate destination ID
function validateId(req, res, next) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      error: "Destination ID must be a positive integer"
    });
  }

  req.destinationId = id;
  next();
}

// 1. CREATE a destination
app.post("/api/destinations", validateDestination, (req, res) => {
  const { name, country, duration, budget } = req.body;

  const newDestination = {
    id: nextId++,
    name,
    country,
    duration,
    budget
  };

  destinations.push(newDestination);

  res.status(201).json({
    message: "Destination added successfully",
    destination: newDestination
  });
});

// 2. READ all destinations with filters and sorting
app.get("/api/destinations", (req, res) => {
  let result = [...destinations];

  const {
    name,
    minDuration,
    maxDuration,
    sortBy,
    order
  } = req.query;

  // Filter by destination name (case-insensitive)
  if (name !== undefined) {
    result = result.filter(destination =>
      destination.name.toLowerCase().includes(name.toLowerCase())
    );
  }

  // Filter by minimum duration
  if (minDuration !== undefined) {
    const min = Number(minDuration);

    if (!Number.isInteger(min) || min <= 0) {
      return res.status(400).json({
        error: "minDuration must be a positive integer"
      });
    }

    result = result.filter(
      destination => destination.duration >= min
    );
  }

  // Filter by maximum duration
  if (maxDuration !== undefined) {
    const max = Number(maxDuration);

    if (!Number.isInteger(max) || max <= 0) {
      return res.status(400).json({
        error: "maxDuration must be a positive integer"
      });
    }

    result = result.filter(
      destination => destination.duration <= max
    );
  }

  // Check minimum and maximum duration
  if (
    minDuration !== undefined &&
    maxDuration !== undefined &&
    Number(minDuration) > Number(maxDuration)
  ) {
    return res.status(400).json({
      error: "minDuration cannot be greater than maxDuration"
    });
  }

  // Sorting
  if (sortBy !== undefined) {
    const allowedFields = [
      "name",
      "country",
      "duration",
      "budget"
    ];

    if (!allowedFields.includes(sortBy)) {
      return res.status(400).json({
        error: "Invalid sort field. Use name, country, duration or budget"
      });
    }

    const sortOrder = order || "asc";

    if (!["asc", "desc"].includes(sortOrder)) {
      return res.status(400).json({
        error: "Order must be asc or desc"
      });
    }

    result.sort((a, b) => {
      let comparison;

      if (sortBy === "name" || sortBy === "country") {
        comparison = a[sortBy].localeCompare(b[sortBy]);
      } else {
        comparison = a[sortBy] - b[sortBy];
      }

      return sortOrder === "desc" ? -comparison : comparison;
    });
  } else if (order !== undefined) {
    return res.status(400).json({
      error: "sortBy is required when order is provided"
    });
  }

  res.status(200).json(result);
});

// 3. SUMMARY of all destinations
// Keep this route before /api/destinations/:id
app.get("/api/destinations/summary", (req, res) => {
  const durations = destinations.map(
    destination => destination.duration
  );

  const total = destinations.length;

  const sum = durations.reduce((a, b) => a + b, 0);

  const average = total > 0 ? sum / total : 0;
  const min = total > 0 ? Math.min(...durations) : null;
  const max = total > 0 ? Math.max(...durations) : null;

  res.status(200).json({
    total,
    average,
    min,
    max,
    sum
  });
});

// 4. READ a destination by ID
app.get("/api/destinations/:id", validateId, (req, res) => {
  const destination = destinations.find(
    item => item.id === req.destinationId
  );

  if (!destination) {
    return res.status(404).json({
      error: "Destination not found"
    });
  }

  res.status(200).json(destination);
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: "Endpoint not found"
  });
});

// Handle malformed JSON and unexpected errors
app.use((err, req, res, next) => {
  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    "body" in err
  ) {
    return res.status(400).json({
      error: "Invalid JSON request body"
    });
  }

  console.error(err);

  res.status(500).json({
    error: "Internal server error"
  });
});

// Start server
app.listen(PORT, () => {
  console.log(
    `Travel Destination API running at http://localhost:${PORT}`
  );
});
