import { ThemeProvider } from '@emotion/react'
import './App.css'
import Routes from '@/routes'
import { theme } from '@/theme'
import { CssBaseline } from '@mui/material'
import { useEffect } from 'react'
import { Amplify } from 'aws-amplify'
import { ToastContainer } from 'react-toastify'
import { Provider } from 'react-redux'
import { store } from './store'
Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_COGNITO_POOL_CLIENT_ID,
      loginWith: {
        oauth: {
          domain: import.meta.env.VITE_COGNITO_OAUTH_DOMAIN,
          scopes: [
            // "phone",
            "email",
            "openid",
            "profile",
            // "aws.cognito.signin.user.admin"
          ],
          redirectSignIn: [import.meta.env.VITE_APP_DOMAIN],
          redirectSignOut: [import.meta.env.VITE_APP_DOMAIN],
          responseType: 'code',
        }
      }
    },
  },
  API: {
    GraphQL: {
      defaultAuthMode: 'iam',
      endpoint: import.meta.env.VITE_API_END_POINT,
      region: import.meta.env.VITE_COGNITO_REGION,
    }
  }
});
function App() {

  useEffect(() => {

  }, []);
  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick={false}
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        limit={1}
        stacked={false}
      />
      <Provider store={store}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <Routes />
        </ThemeProvider>
      </Provider>
    </>
  )
}

export default App;
