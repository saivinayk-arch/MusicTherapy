// gesture-handler must be imported before anything else (required by @react-navigation/stack)
import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import App from './App';

registerRootComponent(App);
