export default function DrawingPage({ mode }) {
  return (
    <main className="flex flex-1 items-center justify-center border-4 border-frame bg-canvasbg p-6 text-center">
      <div>
        <h2 className="text-2xl font-bold">New Drawing</h2>
        <p className="mt-2 text-gray-700">
          Current mode: <b className="capitalize">{mode}</b>
        </p>
        <p className="mt-1 text-sm text-gray-500">The drawing canvas will go here.</p>
      </div>
    </main>
  );
}
