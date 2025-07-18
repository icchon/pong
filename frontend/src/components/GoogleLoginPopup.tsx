import { Popup } from './Popup'
// import { AuthContext } from '../context/AppContext'

type GoogleLoginPopupProps = {
  onClose: () => void
  onLoginSuccess: () => void
}

export function GoogleLoginPopup({ onClose, onLoginSuccess }: GoogleLoginPopupProps) {
  const handleGoogleLogin = () => {
    // TODO: Google OAuthの実装
    console.log('Logging in with Google...')
    onLoginSuccess()
  }

  return (
    <Popup
      title="Google Login"
      message="オンライン対戦を始めるにはログインが必要です。"
      onClose={onClose}
      buttons={[
        {
          label: 'Login with Google',
          onClick: handleGoogleLogin,
        },
      ]}
    />
  )
}
