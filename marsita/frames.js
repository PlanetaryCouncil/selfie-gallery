const marsitaFrames = [
  {
    "id": "backlight",
    "title": "Backlight",
    "seed": "47edd62e68b8c84ad397c6bf0ee5fbb19be6ddf16f7f4ef23b6980f5a9e366e7"
  },
  {
    "id": "bus",
    "title": "On a bus",
    "seed": "5552f4f4666b87d67847d4bd4f433c9772f7dee7b904b249af2ae16a934be19b"
  },
  {
    "id": "rabbit",
    "title": "The white rabbit",
    "seed": "0d9c5cfa1472ebff44fb95678fce0f3a3b9560dea1a7c8b5a2821df8fca29a26"
  },
  {
    "id": "smile",
    "title": "Marsita :)",
    "seed": "f5502e5dffdd66a4442282a0690143816dce0b2372378b7c83cfac52bc9d80eb"
  },
  {
    "id": "laptop",
    "title": "Old laptop",
    "seed": "a98942229fd94a22c5b782f3a604aa7718a01f39cb2b45821209777d1f6a01d5"
  },
  {
    "id": "popup",
    "title": "The popup",
    "seed": "5a2b770db3a437da1979623c09111dcb05e76cfac155c7f356fadcc3e9b7cbb5"
  },
  {
    "id": "shades",
    "title": "Block shades",
    "seed": "43b1456842a2cc63f8f94f55275d9af314e251a65b6e076a9215eee3a66f6fc2"
  },
  {
    "id": "outline",
    "title": "The first outline",
    "seed": "046a99f9c4ee935dbc92b235e35c6c3b54d3b2be88a76dae6b41b96dd0b20d62"
  }
];

// The old laptop submission has ten trailing blank rows. Keep the saved
// text intact but exclude that padding from previews and comparison scores.
function visibleRows(id, art) {
  const lines = art.split('\n');
  if (id === 'laptop' && lines.length === 40 && lines.slice(30).every(line => !line.trim())) {
    return lines.slice(0,30);
  }
  return lines;
}
