
type MenuButtonProps = {
  text: string
  onClick?: () => void
}

export function MenuButton({ text, onClick }: MenuButtonProps) {
  return (
    <button
      className="bg-gray-300 hover:bg-gray-400 text-black text-lg py-2 px-8 rounded-md shadow"
      onClick={onClick}
    >
      {text}
    </button>
  )
}

// onClickにボタンがクリックされたときに呼び出される関数を設定する(今は省略しておけ)