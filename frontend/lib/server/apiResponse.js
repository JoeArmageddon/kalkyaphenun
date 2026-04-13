import { NextResponse } from 'next/server';

export const jsonResponse = (body, status = 200) => NextResponse.json(body, { status });

export const errorResponse = (error, fallback = 'Request failed') => {
  console.error(error);

  return jsonResponse(
    {
      message: error?.message || fallback,
      fallback: 'AI styling is temporarily unavailable. Please try again with fewer wardrobe items.'
    },
    error?.statusCode || 500
  );
};
