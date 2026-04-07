require("dotenv").config();
const Groq = require("groq-sdk");
const readline = require("readline");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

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
        content: `You are a dog breed matcher. Given a user input, return ONLY the closest matching breed from this list: ${allBreeds.join(", ")}. Return ONLY the breed name in lowercase. No explanation, no punctuation.`,
      },
      { role: "user", content: userInput },
    ],
  });
  return llmResponse.choices[0].message.content.trim().toLowerCase();
}

async function main() {
  console.log("Dog Image Generator");
  console.log('Type a dog breed and press Enter. Type "exit" to quit.\n');

  const allBreeds = await getAllBreeds();

  const ask = () => {
    rl.question("Enter breed: ", async (input) => {
      if (input.toLowerCase() === "exit") {
        console.log("Goodbye!");
        rl.close();
        return;
      }

      if (!input.trim()) { ask(); return; }

      try {
        const matchedBreed = await matchBreed(input, allBreeds);
        if (!allBreeds.includes(matchedBreed)) {
          console.log(`Could not find a match for "${input}". Try another breed.\n`);
        } else {
          const imageUrl = await getRandomImage(matchedBreed);
          console.log(`\nBreed matched : ${matchedBreed}`);
          console.log(`Image URL     : ${imageUrl}\n`);
        }
      } catch (err) {
        console.log("Error:", err.message);
      }

      ask();
    });
  };

  ask();
}

main();
