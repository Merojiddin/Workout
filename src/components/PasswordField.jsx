import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useT } from '../i18n'

export function PasswordField({ id, name, label, autoComplete, minLength }) {
  const t = useT()
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  const action = t(visible ? 'auth.hide' : 'auth.show')

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password-control">
        <input
          autoCapitalize="none"
          autoComplete={autoComplete}
          autoCorrect="off"
          id={id}
          minLength={minLength}
          name={name}
          required
          spellCheck={false}
          type={visible ? 'text' : 'password'}
        />
        <button
          aria-controls={id}
          aria-label={action + ' ' + label}
          className="auth-password-toggle"
          onClick={() => setVisible((value) => !value)}
          type="button"
        >
          <Icon size={18} aria-hidden="true" />
          {action}
        </button>
      </div>
    </div>
  )
}
