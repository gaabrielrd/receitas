const { GoogleGenAI } = require('@google/genai');

const project = process.argv[2];
if (!project) {
  throw new Error('Informe o project ID: node functions/vertex_test.js <project-id>');
}

const ai = new GoogleGenAI({
  vertexai: true,
  project,
  location: 'us-central1',
  apiVersion: 'v1',
});

async function run() {
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: 'A test image of a cake',
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/jpeg',
      aspectRatio: '16:9',
      imageSize: '1K',
    },
  });
  console.log('SUCCESS', response.generatedImages.length);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
