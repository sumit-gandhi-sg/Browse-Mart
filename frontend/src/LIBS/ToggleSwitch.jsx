import { useEffect, useState } from "react";

const ToggleSwitch = ({ visibiltyState = true, onToggle }) => {
  const [isOn, setIsOn] = useState(visibiltyState);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    setIsOn(visibiltyState);
  }, [visibiltyState]);

  const handleToggle = async () => {
    if (isUpdating) return;
    const nextState = !isOn;
    setIsOn(nextState);
    if (!onToggle) return;
    setIsUpdating(true);
    try {
      const result = await onToggle(nextState);
      if (result === false) {
        setIsOn(!nextState);
      }
    } catch {
      setIsOn(!nextState);
    } finally {
      setIsUpdating(false);
    }
  };
  return (
    <div className="flex items-center">
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        disabled={isUpdating}
        className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-all duration-300 ${
          isOn ? "bg-blue-500" : "bg-gray-300"
        } ${isUpdating ? "opacity-60 cursor-wait" : ""}`}
        onClick={handleToggle}
      >
        <div
          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
            isOn ? "translate-x-6" : "translate-x-0"
          }`}
        ></div>
      </button>
    </div>
  );
};
export default ToggleSwitch;
