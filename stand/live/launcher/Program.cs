using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;

internal static class Program
{
    private static string Extract()
    {
        string releases = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                       "MTS-Dispatch-Live", "releases");
        Directory.CreateDirectory(releases);
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("stand.zip"))
        using (var sha = SHA256.Create())
        {
            string key = BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "");
            string release = Path.Combine(releases, key);
            if (!Directory.Exists(release))
            {
                string staging = Path.Combine(releases, Guid.NewGuid().ToString("N"));
                string boundary = staging + Path.DirectorySeparatorChar;
                Directory.CreateDirectory(staging);
                stream.Position = 0;
                using (var archive = new ZipArchive(stream, ZipArchiveMode.Read, true))
                {
                    foreach (var item in archive.Entries)
                    {
                        string target = Path.GetFullPath(Path.Combine(staging, item.FullName));
                        if (!target.StartsWith(boundary, StringComparison.OrdinalIgnoreCase))
                            throw new InvalidDataException("Invalid path in the embedded archive.");
                        Directory.CreateDirectory(Path.GetDirectoryName(target));
                        if (item.Name.Length > 0) item.ExtractToFile(target);
                    }
                }
                try { Directory.Move(staging, release); }
                catch (IOException) { if (!Directory.Exists(release)) throw; }
            }
            return Path.Combine(release, "MTS-Dispatch");
        }
    }

    private static int Main(string[] args)
    {
        try
        {
            string project = Extract();
            if (Array.IndexOf(args, "--extract-only") != -1) { Console.WriteLine(project); return 0; }
            string command = "-NoLogo -NoProfile -ExecutionPolicy RemoteSigned -File \"" +
                             Path.Combine(project, "live", "start.ps1") + "\"";
            if (Array.IndexOf(args, "--no-browser") != -1) command += " -NoBrowser";
            if (Array.IndexOf(args, "--stop") != -1) command += " -Stop";
            using (var process = Process.Start(new ProcessStartInfo("powershell.exe", command)
                       { WorkingDirectory = project, UseShellExecute = false }))
            {
                process.WaitForExit();
                if (process.ExitCode != 0 && !Console.IsInputRedirected && args.Length == 0)
                { Console.WriteLine("Press Enter to close."); Console.ReadLine(); }
                return process.ExitCode;
            }
        }
        catch (Exception ex) { Console.Error.WriteLine(ex.Message); return 1; }
    }
}
