import { useState } from 'react';
import { Popup } from './Popup';

type NicknamePopupProps = {
  onClose: () => void;
  onSave: (nickname: string) => void;
};

export function NicknamePopup({ onClose, onSave }: NicknamePopupProps) {
  const [nickname, setNickname] = useState('');

  const handleSave = () => {
    if (nickname.trim() !== '') {
      onSave(nickname);
    }
  };

  return (
    <Popup
      title="ニックネーム設定"
      message="オンライン対戦を始める前に、ニックネームを設定してください。"
      onClose={onClose}
      buttons={[
        {
          label: '保存',
          onClick: handleSave,
        },
      ]}
    >
      <input
        type="text"
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        placeholder="ニックネームを入力"
        className="border p-2 rounded w-full mb-4"
      />
    </Popup>
  );
}
