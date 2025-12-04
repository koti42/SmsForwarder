/**
 * @format
 */

import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import smsHeadlessHandler from './src/services/headless';

AppRegistry.registerComponent(appName, () => App);
AppRegistry.registerHeadlessTask('SMS_FORWARDER_TASK', () => smsHeadlessHandler);
