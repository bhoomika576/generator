const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function getAllBreeds() {
  const res = await fetch("https://dog.ceo/api/breeds/list/all");
  const data = await res.json();
  return Object.keys(data.message);
}

async function getRandomImage(breed) {
  const res = await fetch(`https://dog.ceo/api/breed/${breed}/images/random`);
  const data = await res.json();
  return data.status === "success" ? data.message : null;
}

async function matchBreed(userInput, allBreeds) {
  const llmResponse = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: `You are a dog breed matcher. Given a user input, return ONLY the closest matching breed from this list: ${allBreeds.join(", ")}. 
                  Return ONLY the breed name in lowercase. No explanation, no punctuation.`,
      },
      { role: "user", content: userInput },
    ],
  });
  return llmResponse.choices[0].message.content.trim().toLowerCase();
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { breed } = req.body;

  if (!breed) {
    return res.status(400).json({ error: "Breed input is required" });
  }

  try {
    const allBreeds = await getAllBreeds();
    const matchedBreed = await matchBreed(breed, allBreeds);

    if (!allBreeds.includes(matchedBreed)) {
      return res.status(404).json({ error: `Could not find a match for "${breed}". Try another breed.` });
    }

    const imageUrl = await getRandomImage(matchedBreed);
    return res.status(200).json({ matchedBreed, imageUrl });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};