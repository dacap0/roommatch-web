import Link from 'next/link'

export default function AuthCodeErrorPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 text-center">
        {/* 아이콘 영역 */}
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-red-100">
          <svg
            className="h-12 w-12 text-red-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        {/* 텍스트 메시지 영역 */}
        <div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            로그인에 실패했습니다
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            인증 시간이 만료되었거나, 잘못된 접근입니다.<br />
            잠시 후 다시 시도해 주세요.
          </p>
        </div>

        {/* 버튼 영역 */}
        <div className="mt-8 space-y-4">
          <Link
            href="/login"
            className="group relative flex w-full justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            로그인 페이지로 돌아가기
          </Link>
          
          <Link
            href="/"
            className="flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            홈으로 가기
          </Link>
        </div>
      </div>
    </div>
  )
}