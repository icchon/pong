type FriendItemProps = {
  name: string
}

export function FriendItem({ name }: FriendItemProps) {
  return (
    <div className="flex items-center justify-between bg-gray-200 px-2 py-1 mb-1">
      <span>{name}</span>
    </div>
  )
}
