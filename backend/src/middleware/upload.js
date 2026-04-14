import multer from 'multer';

const storage = multer.memoryStorage();

export const imageUpload = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024
  },
  fileFilter: (_request, file, callback) => {
    if (file.mimetype.startsWith('image/')) {
      callback(null, true);
      return;
    }

    callback(new Error('Only image uploads are supported'));
  }
});

export const audioUpload = multer({
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024
  }
});
