import auth from "@react-native-firebase/auth";

export const sendOTP = async (phone) => {

  return auth().signInWithPhoneNumber(`+91${phone}`);
};