import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const navigate = useNavigate();
  return (
    <main className="flex flex-1 items-center justify-center">
      <div className="w-full max-w-sm bg-panel p-6 text-center">
        <h2 className="text-2xl font-bold">Fruit Sketch</h2>
        <p className="mb-4 mt-1 text-gray-700">Parent login</p>
        <button
          onClick={() => navigate("/")}
          className="w-full bg-userbox px-4 py-2 font-bold hover:brightness-105"
        >
          Log in (demo)
        </button>
      </div>
    </main>
  );
}
