import './globals.css';

export const metadata = {
  title: 'Kal Kya Pehnun?',
  description: 'AI wardrobe assistant and personal stylist.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
