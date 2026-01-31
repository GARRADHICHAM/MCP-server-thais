import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
// Thaïs API configuration
const THAIS_API_BASE_URL = "https://demo.thais-hotel.com/hub";
const TOKEN = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpYXQiOjE3Njk4NjQzOTQsImV4cCI6MTc2OTkwMDM5NCwidXNlcl9pZCI6NiwidXNlcl91c2VybmFtZSI6InRoYWlzQVBJIn0.MwoXsRH6eTsIDmZ9tOiaM9cI_KqUY-WnOdiG3bedBrw";
// Helper function to make authenticated requests to Thaïs API
async function makeThaisRequest(token, params) {
    const baseUrl = `${THAIS_API_BASE_URL}/api/partner/hotel/apr/availabilities/currents`;
    const url = new URL(baseUrl);
    // Required query params
    url.searchParams.append("from", params.from);
    url.searchParams.append("to", params.to);
    console.error("➡️ Request URL:", url.toString());
    const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status} - ${errorText}`);
    }
    const data = await response.json();
    console.error("📦 API Response:", JSON.stringify(data, null, 2));
    return data;
}
// Create MCP server
const server = new Server({
    name: "thais-mcp-server",
    version: "1.0.0"
}, {
    capabilities: {
        tools: {}
    }
});
// Input schema for availability check
const CheckAvailabilityInputSchema = z.object({
    checkIn: z.string().describe("Check-in date in YYYY-MM-DD format (e.g., '2025-02-06')"),
    checkOut: z.string().describe("Check-out date in YYYY-MM-DD format (e.g., '2025-02-12')"),
    adults: z.number().int().min(1).describe("Number of adults (minimum 1)"),
    children: z.number().int().min(0).default(0).describe("Number of children (optional, default 0)")
});
// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "thais_check_availability",
                description: `Check if rooms are available for the specified dates and number of guests.

This tool queries the Thaïs hotel system to find available rooms for a given period.

Args:
  - checkIn (string): Check-in date in YYYY-MM-DD format
  - checkOut (string): Check-out date in YYYY-MM-DD format
  - adults (number): Number of adults (minimum 1)
  - children (number): Number of children (optional, default 0)

Returns:
  JSON with available rooms and their details including room type name, capacity, availability status, and rates/prices if available.

Examples:
  - "Is there a room available for 2 people from February 6 to 12?" 
    -> checkIn="2025-02-06", checkOut="2025-02-12", adults=2
  - "Room for 2 adults and 1 child next week?"
    -> checkIn="2025-02-03", checkOut="2025-02-10", adults=2, children=1`,
                inputSchema: {
                    type: "object",
                    properties: {
                        checkIn: {
                            type: "string",
                            description: "Check-in date in YYYY-MM-DD format (e.g., '2025-02-06')"
                        },
                        checkOut: {
                            type: "string",
                            description: "Check-out date in YYYY-MM-DD format (e.g., '2025-02-12')"
                        },
                        adults: {
                            type: "number",
                            description: "Number of adults (minimum 1)"
                        },
                        children: {
                            type: "number",
                            description: "Number of children (optional, default 0)",
                            default: 0
                        }
                    },
                    required: ["checkIn", "checkOut", "adults"]
                }
            }
        ]
    };
});
// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name === "thais_check_availability") {
        try {
            // Validate input
            const params = CheckAvailabilityInputSchema.parse(request.params.arguments);
            console.error(`🔍 Checking availability from ${params.checkIn} to ${params.checkOut} for ${params.adults} adults and ${params.children} children`);
            // Call Thaïs availability API (only with checkIn and checkOut as you requested)
            const data = await makeThaisRequest(TOKEN, {
                from: params.checkIn,
                to: params.checkOut,
            });
            // Check if we have data
            if (!data) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Aucune donnée retournée par l'API pour la période du ${params.checkIn} au ${params.checkOut}.`
                        }
                    ]
                };
            }
            // Try to format response based on actual API structure
            // You may need to adjust this based on what the API actually returns
            let response = `Résultat de disponibilité du ${params.checkIn} au ${params.checkOut} pour ${params.adults} adulte(s) et ${params.children} enfant(s):\n\n`;
            response += JSON.stringify(data, null, 2);
            return {
                content: [
                    {
                        type: "text",
                        text: response
                    }
                ]
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            console.error("❌ Error:", errorMessage);
            return {
                content: [
                    {
                        type: "text",
                        text: `Erreur lors de la vérification de disponibilité: ${errorMessage}`
                    }
                ],
                isError: true
            };
        }
    }
    throw new Error(`Unknown tool: ${request.params.name}`);
});
// Run with stdio transport
async function runStdio() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("✅ Thaïs MCP server running on stdio");
}
// Start the server
runStdio().catch(error => {
    console.error("💥 Server error:", error);
    process.exit(1);
});
// Export for testing purposes
export { makeThaisRequest, server };
//# sourceMappingURL=index.js.map