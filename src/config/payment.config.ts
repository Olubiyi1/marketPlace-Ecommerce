import axios from "axios";
import config from "./config.js";

const paystackClient = axios.create({
    baseURL:"https://api.paystack.co",
    headers:{
        Authorization:`Bearer ${config.paystack_secret_key}`,
        "Content-Type":"application/json"
    }
})
export default paystackClient;