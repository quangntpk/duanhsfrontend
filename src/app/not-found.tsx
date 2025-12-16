import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="text-center">
        <h1 className="mb-4 text-6xl font-bold text-gray-900 dark:text-white">
          404
        </h1>
        <p className="mb-8 text-2xl text-gray-600 dark:text-gray-400">
         Trang này ko tồn tại
        </p>
        <Link
          href="/"
          className="rounded-full bg-black px-6 py-3 text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
        >
          Trở về trang chủ
        </Link>
      </div>
    </div>
  );
}