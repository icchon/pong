import { useState } from 'react';

export const GameConfig = () => {
  const [selectedSpeed, setSelectedSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');

  const handleSpeedSelect = (speed: 'slow' | 'normal' | 'fast') => {
    setSelectedSpeed(speed);
    // TODO: WebSocketでconfigを送信する
    console.log(`Selected speed: ${speed}`);
  };

  return (
    <div className="p-4">
      <h3 className="text-xl font-bold mb-4">ゲーム速度を選択</h3>
      <div className="flex justify-center space-x-4 mb-6">
        <button
          className={`px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === 'slow' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}
          onClick={() => handleSpeedSelect('slow')}
        >
          遅い
        </button>
        <button
          className={`px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === 'normal' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}
          onClick={() => handleSpeedSelect('normal')}
        >
          普通
        </button>
        <button
          className={`px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === 'fast' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}
          onClick={() => handleSpeedSelect('fast')}
        >
          速い
        </button>
      </div>
      <div className="text-center">
      </div>
    </div>
  );
};