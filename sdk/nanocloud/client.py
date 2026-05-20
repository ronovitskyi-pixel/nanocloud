import time
import requests

class NanocloudException(Exception):
    """Base exception class for all errors generated inside the Nanocloud runtime."""
    pass

class NanocloudClient:
    def __init__(self, api_key: str, base_url: str = "https://nanocloud.wasmer.app"):
        if not api_key:
            raise NanocloudException("An active, non-null authentication API key token signature is required.")
        self.api_key = api_key
        self.base_url = base_url.rstrip('/')
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

    def list_models(self) -> list:
        """Fetch all currently discoverable active models directly from Arena AI."""
        try:
            response = requests.get(f"{self.base_url}/api/v1/models", timeout=15)
            response.raise_for_status()
            return response.json().get("models", [])
        except Exception as e:
            raise NanocloudException(f"Failed to pull upstream model schemas: {str(e)}")

    def send_prompt(self, model: str, prompt: str, image_url: str = None) -> str:
        """Synchronously dispatches a job request and blocks execution until the remote worker completes."""
        payload = {"model": model, "prompt": prompt}
        if image_url:
            payload["imageUrl"] = image_url

        try:
            dispatch_res = requests.post(
                f"{self.base_url}/api/v1/jobs", 
                json=payload, 
                headers=self.headers, 
                timeout=10
            )
            dispatch_res.raise_for_status()
            job_data = dispatch_res.json()
            job_id = job_data.get("jobId")
        except Exception as e:
            raise NanocloudException(f"Network processing exception initializing execution loop context: {str(e)}")

        # Execution Polling Management Circuit
        while True:
            try:
                status_res = requests.get(f"{self.base_url}/api/v1/jobs/{job_id}", headers=self.headers, timeout=10)
                status_res.raise_for_status()
                state = status_res.json()
                
                status = state.get("status")
                if status == "COMPLETED":
                    return state.get("response")
                elif status == "FAILED":
                    raise NanocloudException(f"Remote automation container exception: {state.get('error')}")
                
                time.sleep(2)
            except Exception as e:
                if isinstance(e, NanocloudException):
                    raise e
                raise NanocloudException(f"Polling connection failure encountered during transaction routing: {str(e)}")
