const { GoogleGenAI } = require('@google/genai');

const project = process.argv[2];
if (!project) {
  throw new Error('Informe o project ID: node functions/vertex_test.js <project-id>');
}

const ai = new GoogleGenAI({
  vertexai: true,
  project,
  location: 'global',
  apiVersion: 'v1',
});

async function run() {
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-image',
    contents: 'A test image of a cake',
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: {
        outputMimeType: 'image/jpeg',
        aspectRatio: '16:9',
        imageSize: '1K',
      },
    },
  });
  const image = response.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data);
  if (!image) throw new Error('Nenhuma imagem retornada pelo modelo.');
  console.log('SUCCESS', image.inlineData.mimeType);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
