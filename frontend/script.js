async function submitData() {
    const input = document.getElementById("inputData").value;
    const result = document.getElementById("result");

    try {
        const parsedData = JSON.parse(input);

        const response = await fetch("http://localhost:3000/bfhl", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                data: parsedData
            })
        });

        const data = await response.json();

        result.textContent = JSON.stringify(data, null, 2);

    } catch (error) {
        result.textContent = "Error: Please enter valid JSON format.";
    }
}